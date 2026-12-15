<?php
namespace App\Services;

/**
 * NexziAiService
 * Basic Trial AI Assistant Engine for the Engineering Dept CE & IT Portal.
 * Aggregates live portal data (faculty, timetables, student divisions, zero-student logs,
 * workload reports, CTL drive scans, calendar, and roles) to answer user questions.
 */
class NexziAiService
{
    /**
     * Get starter summary & suggested prompts for the Nexzi AI chat drawer.
     */
    public static function getStarterSummary(?array $currentUser = null): array
    {
        $metrics = DashboardDataService::getDashboardMetrics($currentUser);
        $m = $metrics['metrics'] ?? [];

        return [
            'greeting' => 'Hi ' . ($currentUser['name'] ?? 'Admin') . '! I am **Nexzi AI** (Basic Trial). Ask me anything about faculty, timetables, who is free right now, zero-student alerts, CTL drive scans, reports, or holidays.',
            'quickStats' => [
                ['label' => 'Total Faculty', 'value' => $m['totalFaculty'] ?? 0],
                ['label' => "Today's Lectures", 'value' => $m['todayTotalLectures'] ?? 0],
                ['label' => 'Zero-Student Logs', 'value' => $m['zeroStudentAlerts'] ?? 0],
                ['label' => 'Divisions', 'value' => $m['activeStudentDivisions'] ?? 0],
            ],
            'suggestions' => [
                'Portal summary',
                'Who is free right now?',
                "Today's active lectures",
                'Zero student alerts',
                'CTL Drive scan status',
                'Upcoming holidays',
            ],
        ];
    }

    /**
     * Answer a natural-language question using conversational AI style + live portal data.
     */
    public static function answer(string $question, ?array $currentUser = null): array
    {
        $q = trim($question);
        $qLower = strtolower(preg_replace('/[^\w\s\'-]/u', ' ', $q));
        $qLower = trim(preg_replace('/\s+/', ' ', $qLower));
        $firstName = self::getFirstName($currentUser);

        // 0. Conversational Greetings, Small Talk & Identity (No data dump!)
        $conversational = self::handleConversational($qLower, $firstName);
        if ($conversational !== null) {
            return $conversational;
        }

        $base = defined('BASE_PATH') ? BASE_PATH : dirname(__DIR__, 2);

        $users = self::loadJson($base . '/config/users.json');
        $timetable = self::loadJson($base . '/uploads/timetable/timetable_data.json');
        $studentCache = self::loadJson($base . '/uploads/student_timetable/student_timetable_cache.json');
        $zeroRecords = self::loadJson($base . '/uploads/zero_student/records.json');
        $reportRecords = self::loadJson($base . '/uploads/reports/records.json');
        $driveRecords = self::loadJson($base . '/uploads/ctldrive/records.json');
        $rolesConfig = self::loadJson($base . '/config/roles.json');
        $dashboard = DashboardDataService::getDashboardMetrics($currentUser);

        $dayKey = self::detectDayKey($qLower) ?? ($dashboard['currentDay'] ?? 'MON');

        // 1. Specific room / lab query (e.g. FF-38, TF-05, GF-21)
        if (preg_match('/\b([gtfsx]f[- ]?\d+[a-z]?)\b/i', $q, $roomMatch)) {
            $roomCode = strtoupper(str_replace(' ', '-', $roomMatch[1]));
            return self::handleRoomQuery($roomCode, $dayKey, $timetable, $users);
        }

        // 2. Specific faculty lookup by name or initials
        $matchedFaculty = self::findMatchingFaculty($qLower, $users, $timetable);
        if ($matchedFaculty !== null && !self::isGeneralListQuery($qLower)) {
            return self::handleFacultyDetailQuery($matchedFaculty, $dayKey, $qLower, $currentUser, $timetable, $zeroRecords, $driveRecords);
        }

        // 3. Free / Available / Busy faculty right now
        if (self::containsAny($qLower, ['free', 'available', 'busy', 'right now', 'current lecture', 'ongoing', 'running now'])) {
            return self::handleLiveStatusQuery($qLower, $timetable, $users, $dashboard);
        }

        // 4. Zero-student incidents
        if (self::containsAny($qLower, ['zero', 'incident', 'absent', 'no student', 'claim', 'alert'])) {
            return self::handleZeroStudentQuery($zeroRecords);
        }

        // 5. CTL Drive & Activity
        if (self::containsAny($qLower, ['drive', 'ctl', 'folder', 'scan', 'compliance', 'doc'])) {
            return self::handleCtlDriveQuery($driveRecords, $dashboard);
        }

        // 6. Reports & Workload
        if (self::containsAny($qLower, ['report', 'workload', 'hours', 'load'])) {
            return self::handleWorkloadAndReportsQuery($reportRecords, $timetable, $dashboard);
        }

        // 7. Academic Calendar / Holidays / Meetings / Syllabus
        if (self::containsAny($qLower, ['holiday', 'calendar', 'meeting', 'term', 'semester', 'syllabus', 'exam', 'paper'])) {
            return self::handleCalendarAndSyllabusQuery($qLower, $dashboard);
        }

        // 8. Student Timetable / Divisions
        if (self::containsAny($qLower, ['student', 'division', 'batch', 'btech', 'diploma', 'mtech'])) {
            return self::handleStudentDivisionsQuery($studentCache, $dashboard);
        }

        // 9. Roles & Permissions
        if (self::containsAny($qLower, ['role', 'permission', 'access', 'super admin', 'hod', 'sub admin'])) {
            return self::handleRolesQuery($rolesConfig, $users);
        }

        // 10. Faculty Directory / Count / HODs
        if (self::containsAny($qLower, ['faculty', 'staff', 'teacher', 'prof', 'department', 'it dept', 'ce dept', 'how many'])) {
            return self::handleFacultyDirectoryQuery($qLower, $users, $dashboard);
        }

        // 11. Today's Lectures / Timetable general query
        if (self::containsAny($qLower, ['today', 'lecture', 'timetable', 'schedule', 'class', 'happening'])) {
            return self::handleDayLecturesQuery($dayKey, $timetable, $dashboard);
        }

        // 12. Explicit Summary / Overview request
        if (self::containsAny($qLower, ['summary', 'overview', 'all data', 'everything', 'portal status', 'dashboard'])) {
            return self::handlePortalSummary($dashboard, $zeroRecords, $reportRecords, $driveRecords);
        }

        // 13. Natural conversational fallback for unrecognized / open-ended questions
        return [
            'answer' => "Hmm, I'm not completely sure what you'd like me to look up for **\"{$q}\"**, {$firstName}. 🤔\n\nI have live access to the **CE & IT Portal** — you can ask me naturally about:\n• **People & Availability:** _\"Who is free right now?\"_, _\"Tell me about Prof. SBC\"_, or _\"List HODs\"_\n• **Schedules & Rooms:** _\"Today's active lectures\"_ or _\"What's in FF-28?\"_\n• **Logs & Compliance:** _\"Any zero student alerts?\"_ or _\"CTL Drive scan status\"_\n• **Overview:** _\"Give me a portal summary\"_",
            'highlights' => [],
            'suggestions' => [
                'Portal summary',
                'Who is free right now?',
                "Today's active lectures",
                'Zero student alerts',
            ],
        ];
    }

    /**
     * Handle natural greetings, small talk, and assistant identity questions like ChatGPT/Gemini/Claude.
     */
    private static function handleConversational(string $qLower, string $firstName): ?array
    {
        $hour = (int)date('G');
        $timeGreeting = $hour < 12 ? 'Good morning' : ($hour < 17 ? 'Good afternoon' : 'Good evening');

        // Pure greetings
        if (preg_match('/^(hi+|hey+|hello+|hii+|heyy+|yo+|hola|namaste|sup|good morning|good afternoon|good evening|gm|ga|ge)(\s+nexzi)?$/i', $qLower)) {
            $replies = [
                "Hey {$firstName}! 👋 {$timeGreeting}! How's it going? What would you like to check in the CE & IT portal today?",
                "Hello {$firstName}! 😊 {$timeGreeting}! I'm right here and connected to live portal data. Ask me anything whenever you're ready!",
                "Hi {$firstName}! 👋 {$timeGreeting}! Need me to check who's free right now, today's lectures, or any zero-student alerts?"
            ];
            return [
                'answer' => $replies[array_rand($replies)],
                'highlights' => [],
                'suggestions' => [
                    'Who is free right now?',
                    "Today's active lectures",
                    'Portal summary',
                    'Zero student alerts',
                ],
            ];
        }

        // How are you / What's up
        if (preg_match('/^(how are you|how r u|how are u|whats up|what s up|how is it going|how do you do)(\s+nexzi)?$/i', $qLower)) {
            return [
                'answer' => "I'm doing great, {$firstName} — all systems are running smoothly and my live portal sync is up to date! 😄 How about you? Anything I can help you look up?",
                'highlights' => [],
                'suggestions' => ['Portal summary', 'Who is free right now?', 'Upcoming holidays'],
            ];
        }

        // Who are you / What can you do
        if (self::containsAny($qLower, ['who are you', 'what are you', 'your name', 'what can you do', 'help me', 'introduce yourself'])) {
            return [
                'answer' => "I'm **NEXZI**, your AI assistant for the **GMIU CE & IT Department Portal**! 🤖✨\n\nI can read live department data and answer your questions in seconds — whether you want to know which faculty member is free right now, check a room's schedule, inspect zero-student incident logs, review CTL Drive scans, or see upcoming academic holidays.\n\nJust ask me naturally like you would with ChatGPT or Gemini!",
                'highlights' => [],
                'suggestions' => ['Who is free right now?', 'Portal summary', 'List HOD and Incharges', 'CTL Drive scan status'],
            ];
        }

        // Thanks / Appreciation
        if (preg_match('/^(thanks|thank you|thx|ty|great|awesome|nice|cool|ok|okay|got it|perfect|good job)(\s+nexzi)?$/i', $qLower)) {
            return [
                'answer' => "You're very welcome, {$firstName}! 😊 Let me know anytime if you need anything else.",
                'highlights' => [],
                'suggestions' => ['Portal summary', 'Who is free right now?', "Today's active lectures"],
            ];
        }

        // Goodbye
        if (preg_match('/^(bye|goodbye|see you|cya|take care)(\s+nexzi)?$/i', $qLower)) {
            return [
                'answer' => "Goodbye, {$firstName}! 👋 Have a great rest of your day. I'll be right here whenever you need me!",
                'highlights' => [],
                'suggestions' => [],
            ];
        }

        return null;
    }

    private static function getFirstName(?array $currentUser): string
    {
        $full = trim((string)($currentUser['name'] ?? 'there'));
        $clean = trim(preg_replace('/^(mr\.|ms\.|mrs\.|dr\.|prof\.)\s*/i', '', $full));
        $parts = preg_split('/\s+/', $clean);
        return !empty($parts[0]) ? $parts[0] : 'there';
    }

    private static function handlePortalSummary(array $dashboard, array $zeroRecords, array $reportRecords, array $driveRecords): array
    {
        $m = $dashboard['metrics'] ?? [];
        $cal = $dashboard['moduleSummaries']['calendar'] ?? [];
        $itCount = $m['deptCounts']['Information Technology'] ?? 0;
        $ceCount = $m['deptCounts']['Computer Engineering'] ?? 0;
        $pendingClaims = count(array_filter($zeroRecords, fn($r) => strtolower($r['claimStatus'] ?? '') === 'pending'));

        $answer = "Here's a live snapshot of the **CE & IT Portal** for **{$dashboard['currentDayFull']}**:\n\n"
            . "• **Faculty & Staff:** We have **{$m['totalFaculty']}** members total (**{$m['activeFaculty']} active**, {$m['inactiveFaculty']} inactive) — {$itCount} in IT and {$ceCount} in CE.\n"
            . "• **Today's Schedule ({$dashboard['currentDay']}):** There are **{$m['todayTotalLectures']} lectures** scheduled today, out of **{$m['totalWeeklyHours']}** weekly periods ({$m['totalWeeklyTheory']} theory, {$m['totalWeeklyLab']} lab).\n"
            . "• **Student Divisions:** **{$m['activeStudentDivisions']}** active divisions.\n"
            . "• **Zero-Student Incidents:** **" . count($zeroRecords) . "** logged so far (**{$pendingClaims}** pending faculty claim).\n"
            . "• **Workload & Drive:** **" . count($reportRecords) . "** saved reports (avg {$m['avgWorkloadPerStaff']} hrs/staff) and **" . count($driveRecords) . "** CTL Drive scans.\n"
            . "• **Academic Term:** " . ($cal['termName'] ?? 'Current Term') . " is **" . ($cal['termPercent'] ?? 0) . "%** complete.\n\n"
            . "Let me know if you'd like to dive deeper into any of these!";

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Active Faculty', 'value' => (string)($m['activeFaculty'] ?? 0)],
                ['label' => "Today's Lectures", 'value' => (string)($m['todayTotalLectures'] ?? 0)],
                ['label' => 'Zero-Student Logs', 'value' => (string)count($zeroRecords)],
                ['label' => 'Drive Scans', 'value' => (string)count($driveRecords)],
            ],
            'suggestions' => [
                'Who is free right now?',
                "Today's active lectures",
                'List HOD and Incharges',
                'Zero student alerts',
            ],
        ];
    }

    private static function handleFacultyDirectoryQuery(string $qLower, array $users, array $dashboard): array
    {
        $m = $dashboard['metrics'] ?? [];
        $itCount = $m['deptCounts']['Information Technology'] ?? 0;
        $ceCount = $m['deptCounts']['Computer Engineering'] ?? 0;

        if (self::containsAny($qLower, ['hod', 'incharge', 'head', 'admin'])) {
            $leaders = array_filter($users, function ($u) {
                $role = strtolower($u['role'] ?? '');
                $desig = strtolower($u['designation'] ?? '');
                return in_array($role, ['hod', 'super_admin', 'sub_admin'], true) || strpos($desig, 'hod') !== false;
            });

            $lines = [];
            foreach (array_slice(array_values($leaders), 0, 10) as $l) {
                $lines[] = "• **{$l['name']}** ({$l['initials']}) — {$l['designation']} | {$l['department']} | `{$l['email']}`";
            }

            return [
                'answer' => "**Department Leadership & Admins (" . count($leaders) . ")**\n\n" . implode("\n", $lines),
                'highlights' => [
                    ['label' => 'Leadership/Admin', 'value' => (string)count($leaders)],
                    ['label' => 'Total Faculty', 'value' => (string)($m['totalFaculty'] ?? count($users))],
                ],
                'suggestions' => ['Portal summary', 'Who is free right now?', 'How many IT faculty?'],
            ];
        }

        $filterDept = null;
        if (strpos($qLower, 'it') !== false && strpos($qLower, 'ce') === false) {
            $filterDept = 'Information Technology';
        } elseif (strpos($qLower, 'ce') !== false && strpos($qLower, 'it') === false) {
            $filterDept = 'Computer Engineering';
        }

        $filtered = $filterDept
            ? array_values(array_filter($users, fn($u) => stripos($u['department'] ?? '', $filterDept) !== false))
            : $users;

        $sample = array_map(fn($u) => "• **{$u['name']}** ({$u['initials']}) — {$u['designation']} | Cabin: " . ($u['setting'] ?: 'N/A'), array_slice($filtered, 0, 8));
        $title = $filterDept ? "{$filterDept} Faculty (" . count($filtered) . ")" : "Faculty Directory Summary (" . count($users) . " total)";

        $answer = "**{$title}**\n"
            . "Active: {$m['activeFaculty']} | Inactive: {$m['inactiveFaculty']} | IT: {$itCount} | CE: {$ceCount}\n\n"
            . implode("\n", $sample);

        if (count($filtered) > 8) {
            $answer .= "\n\n_Showing first 8 of " . count($filtered) . ". Ask about any faculty by name or initials for full details._";
        }

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Total', 'value' => (string)count($filtered)],
                ['label' => 'IT Dept', 'value' => (string)$itCount],
                ['label' => 'CE Dept', 'value' => (string)$ceCount],
            ],
            'suggestions' => ['List HOD and Incharges', 'Who is free right now?', 'Portal summary'],
        ];
    }

    private static function handleFacultyDetailQuery(array $match, string $dayKey, string $qLower, ?array $currentUser, array $timetable, array $zeroRecords, array $driveRecords): array
    {
        $user = $match['user'];
        $ttKey = $match['ttKey'];
        $name = $user['name'] ?? ($timetable[$ttKey]['name'] ?? $ttKey);
        $initials = $user['initials'] ?? $ttKey;

        $wantsCredentials = self::containsAny($qLower, ['credential', 'creditional', 'cred', 'password', 'pass', 'username', 'login']);

        $lines = ["Here are the details for **{$name}** (`{$initials}`):"];
        if (!empty($user)) {
            $lines[] = "• **Designation:** " . ($user['designation'] ?? 'Faculty') . " (" . ($user['department'] ?? 'N/A') . ")";
            $lines[] = "• **Role:** " . ($user['role'] ?? 'staff') . " | **Status:** " . ucfirst($user['status'] ?? 'active');
            $lines[] = "• **Email:** " . ($user['email'] ?? 'N/A') . " | **Cabin:** " . ($user['setting'] ?? 'N/A');
            if (!empty($user['phone']) && $user['phone'] !== '---') {
                $lines[] = "• **Phone:** " . $user['phone'] . (!empty($user['empId']) ? " | **Emp ID:** `{$user['empId']}`" : '');
            }

            if ($wantsCredentials) {
                if (\Core\Auth::can('faculty.view_credentials', $currentUser)) {
                    $lines[] = "\n🔐 **Sign-In Credentials:**";
                    $lines[] = "• **Username:** `" . ($user['username'] ?? 'N/A') . "`";
                    $lines[] = "• **Email Login:** `" . ($user['email'] ?? 'N/A') . "`";
                    $lines[] = "• **Password:** `" . ($user['password'] ?? 'N/A') . "`";
                } else {
                    $lines[] = "\n🔒 _You do not have `faculty.view_credentials` permission to view sign-in passwords._";
                }
            }
        }

        // Day schedule
        $sched = $timetable[$ttKey]['schedule'] ?? [];
        $dayLectures = [];
        $weeklyCount = 0;
        foreach ($sched as $slot) {
            if (!empty($slot['isRecess'])) continue;
            foreach (['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as $d) {
                if (!empty($slot[$d]['occupied'])) $weeklyCount++;
            }
            if (!empty($slot[$dayKey]['occupied'])) {
                $room = $slot[$dayKey]['room'] ?: 'TBA';
                $dayLectures[] = "  - `{$slot['time']}`: **{$slot[$dayKey]['class']}** (Room: {$room})";
            }
        }

        $lines[] = "• **Weekly Load:** {$weeklyCount} periods";
        if (!empty($dayLectures)) {
            $lines[] = "\n**{$dayKey} Schedule:**\n" . implode("\n", $dayLectures);
        } else {
            $lines[] = "\n**{$dayKey} Schedule:** No lectures scheduled.";
        }

        // Zero student count for this faculty
        $zsCount = count(array_filter($zeroRecords, fn($r) => strcasecmp($r['facultyInitials'] ?? '', $initials) === 0));
        $lines[] = "\n• **Zero-Student Logs:** {$zsCount}";

        return [
            'answer' => implode("\n", $lines),
            'highlights' => [
                ['label' => 'Weekly Periods', 'value' => (string)$weeklyCount],
                ['label' => "{$dayKey} Lectures", 'value' => (string)count($dayLectures)],
                ['label' => 'Zero-Student', 'value' => (string)$zsCount],
            ],
            'suggestions' => ["Who is free right now?", "Today's active lectures", "Portal summary"],
        ];
    }

    private static function handleLiveStatusQuery(string $qLower, array $timetable, array $users, array $dashboard): array
    {
        $dayKey = $dashboard['currentDay'] ?? 'MON';
        $nowMinutes = ((int)date('G')) * 60 + (int)date('i');
        $nowFormatted = date('h:i A');

        $busy = [];
        $free = [];

        foreach ($timetable as $facKey => $facData) {
            $isBusy = false;
            $currentClass = '';
            $currentRoom = '';

            foreach ($facData['schedule'] ?? [] as $slot) {
                if (!empty($slot['isRecess'])) continue;
                $entry = $slot[$dayKey] ?? null;
                if (is_array($entry) && !empty($entry['occupied']) && self::isTimeInRange($slot['time'] ?? '', $nowMinutes)) {
                    $isBusy = true;
                    $currentClass = $entry['class'] ?? '';
                    $currentRoom = $entry['room'] ?? '';
                    break;
                }
            }

            $displayName = $facData['name'] ?? $facKey;
            if ($isBusy) {
                $busy[] = "• **{$displayName}** (`{$facKey}`) — {$currentClass}" . ($currentRoom ? " in **{$currentRoom}**" : '');
            } else {
                $free[] = "{$displayName} (`{$facKey}`)";
            }
        }

        $askFree = strpos($qLower, 'free') !== false || strpos($qLower, 'available') !== false;
        if ($askFree) {
            $shownFree = array_slice($free, 0, 18);
            $answer = "**Faculty Free Right Now ({$dayKey}, {$nowFormatted})**\n"
                . count($free) . " free | " . count($busy) . " currently in lecture/lab.\n\n"
                . "• " . implode("\n• ", $shownFree);
            if (count($free) > 18) {
                $answer .= "\n\n_...and " . (count($free) - 18) . " more._";
            }
        } else {
            $shownBusy = array_slice($busy, 0, 15);
            $answer = "**Live Lectures Running Right Now ({$dayKey}, {$nowFormatted})**\n"
                . count($busy) . " active lectures | " . count($free) . " faculty free.\n\n"
                . ($shownBusy ? implode("\n", $shownBusy) : "No lectures are currently running in this time slot.");
        }

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'In Class Now', 'value' => (string)count($busy)],
                ['label' => 'Free Now', 'value' => (string)count($free)],
                ['label' => 'Time', 'value' => $nowFormatted],
            ],
            'suggestions' => $askFree ? ["Current lectures running", "Today's active lectures"] : ["Who is free right now?", "Today's active lectures"],
        ];
    }

    private static function handleRoomQuery(string $roomCode, string $dayKey, array $timetable, array $users): array
    {
        $roomNorm = str_replace('-', '', $roomCode);
        $hits = [];

        foreach ($timetable as $facKey => $facData) {
            foreach ($facData['schedule'] ?? [] as $slot) {
                if (!empty($slot['isRecess'])) continue;
                $entry = $slot[$dayKey] ?? null;
                if (!is_array($entry) || empty($entry['occupied'])) continue;

                $r = strtoupper(str_replace(['-', ' '], '', $entry['room'] ?? ''));
                $c = strtoupper(str_replace(['-', ' '], '', $entry['class'] ?? ''));
                if ($r === $roomNorm || strpos($c, $roomNorm) !== false) {
                    $hits[] = "• `{$slot['time']}` — **{$entry['class']}** by " . ($facData['name'] ?? $facKey);
                }
            }
        }

        // Also check faculty cabins in users.json
        $cabins = array_filter($users, fn($u) => strtoupper(str_replace(['-', ' '], '', $u['setting'] ?? '')) === $roomNorm);

        $answer = "**Room / Location Lookup: {$roomCode} ({$dayKey})**\n\n";
        if (!empty($cabins)) {
            $names = array_map(fn($u) => $u['name'] . " ({$u['initials']})", array_slice(array_values($cabins), 0, 8));
            $answer .= "**Staffroom / Cabin Occupants (" . count($cabins) . "):** " . implode(', ', $names) . "\n\n";
        }
        $answer .= !empty($hits)
            ? "**Scheduled Lectures on {$dayKey} (" . count($hits) . "):**\n" . implode("\n", $hits)
            : "No lectures found in **{$roomCode}** on **{$dayKey}**.";

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Room', 'value' => $roomCode],
                ['label' => "{$dayKey} Slots", 'value' => (string)count($hits)],
            ],
            'suggestions' => ['Who is free right now?', "Today's active lectures", 'Portal summary'],
        ];
    }

    private static function handleDayLecturesQuery(string $dayKey, array $timetable, array $dashboard): array
    {
        $lectures = [];
        foreach ($timetable as $facKey => $facData) {
            foreach ($facData['schedule'] ?? [] as $slot) {
                if (!empty($slot['isRecess'])) continue;
                $entry = $slot[$dayKey] ?? null;
                if (is_array($entry) && !empty($entry['occupied'])) {
                    $lectures[] = "• `{$slot['time']}` — **{$facData['name']}**: {$entry['class']}" . (!empty($entry['room']) ? " ({$entry['room']})" : '');
                }
            }
        }

        $shown = array_slice($lectures, 0, 14);
        $answer = "**Scheduled Lectures for {$dayKey} (" . count($lectures) . " total)**\n\n"
            . ($shown ? implode("\n", $shown) : "No lectures scheduled for {$dayKey}.");
        if (count($lectures) > 14) {
            $answer .= "\n\n_Showing first 14 of " . count($lectures) . ". Ask about a specific faculty or room to filter._";
        }

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Day', 'value' => $dayKey],
                ['label' => 'Total Lectures', 'value' => (string)count($lectures)],
            ],
            'suggestions' => ['Who is free right now?', 'Zero student alerts', 'Portal summary'],
        ];
    }

    private static function handleZeroStudentQuery(array $zeroRecords): array
    {
        $total = count($zeroRecords);
        $pending = 0;
        $claimed = 0;
        foreach ($zeroRecords as $r) {
            if (strtolower($r['claimStatus'] ?? '') === 'pending') {
                $pending++;
            } else {
                $claimed++;
            }
        }

        $recent = array_slice($zeroRecords, 0, 6);
        $lines = array_map(function ($r) {
            $status = $r['claimStatus'] ?? 'Logged';
            return "• **{$r['dateFormatted']}** ({$r['timeInFormatted']}) — **{$r['facultyName']}** | {$r['subject']} ({$r['room']}) — Status: `{$status}`";
        }, $recent);

        $answer = "**Zero-Student Incident Log Summary**\n"
            . "Total Incidents: **{$total}** | Pending Claims: **{$pending}** | Claimed/Resolved: **{$claimed}**\n\n"
            . "**Latest Incidents:**\n" . ($lines ? implode("\n", $lines) : 'No incidents logged.');

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Total Logs', 'value' => (string)$total],
                ['label' => 'Pending Claims', 'value' => (string)$pending],
                ['label' => 'Claimed', 'value' => (string)$claimed],
            ],
            'suggestions' => ['Portal summary', 'CTL Drive scan status', 'Workload reports'],
        ];
    }

    private static function handleCtlDriveQuery(array $driveRecords, array $dashboard): array
    {
        $ctl = $dashboard['moduleSummaries']['ctlActivity'] ?? [];
        $drive = $dashboard['moduleSummaries']['driveCloud'] ?? [];

        $totalScans = count($driveRecords);
        $emailsSent = count(array_filter($driveRecords, fn($r) => !empty($r['emailSent'])));
        $recent = array_slice($driveRecords, 0, 5);
        $lines = array_map(fn($r) => "• **{$r['facultyName']}** ({$r['department']}) — {$r['totalDocs']}/{$r['totalFolders']} non-empty folders (Scanned: {$r['scanDate']})", $recent);

        $answer = "**CTL Drive & Activity Summary**\n"
            . "• **Drive Scans Logged:** {$totalScans} ({$emailsSent} email alerts sent)\n"
            . "• **Cloud Status:** " . ($drive['cloudStatus'] ?? 'Active') . " | **Compliance:** " . ($ctl['approvalRate'] ?? 0) . "%\n\n"
            . "**Recent Folder Scans:**\n" . ($lines ? implode("\n", $lines) : 'No scans logged yet.');

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Drive Scans', 'value' => (string)$totalScans],
                ['label' => 'Emails Sent', 'value' => (string)$emailsSent],
                ['label' => 'Approval Rate', 'value' => ($ctl['approvalRate'] ?? 0) . '%'],
            ],
            'suggestions' => ['Zero student alerts', 'Portal summary', 'Workload reports'],
        ];
    }

    private static function handleWorkloadAndReportsQuery(array $reportRecords, array $timetable, array $dashboard): array
    {
        $m = $dashboard['metrics'] ?? [];
        $answer = "**Workload & Daily Reports Summary**\n"
            . "• **Saved Workload Reports:** " . count($reportRecords) . "\n"
            . "• **Total Weekly Periods:** " . ($m['totalWeeklyHours'] ?? 0) . " ({$m['totalWeeklyTheory']} theory, {$m['totalWeeklyLab']} lab)\n"
            . "• **Avg Workload / Staff:** " . ($m['avgWorkloadPerStaff'] ?? 0) . " periods/week\n"
            . "• **Allotment Readiness:** " . ($m['allotmentPercent'] ?? 0) . "%";

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Reports', 'value' => (string)count($reportRecords)],
                ['label' => 'Weekly Periods', 'value' => (string)($m['totalWeeklyHours'] ?? 0)],
                ['label' => 'Avg / Staff', 'value' => (string)($m['avgWorkloadPerStaff'] ?? 0)],
            ],
            'suggestions' => ["Today's active lectures", 'Who is free right now?', 'Portal summary'],
        ];
    }

    private static function handleCalendarAndSyllabusQuery(string $qLower, array $dashboard): array
    {
        $cal = $dashboard['moduleSummaries']['calendar'] ?? [];
        $syl = $dashboard['moduleSummaries']['syllabus'] ?? [];

        if (self::containsAny($qLower, ['syllabus', 'exam', 'paper'])) {
            $schemes = implode(', ', $syl['schemes'] ?? []);
            return [
                'answer' => "**Syllabus & Exam Papers**\n• **Schemes:** {$schemes}\n• **Semesters Covered:** " . ($syl['semestersCovered'] ?? 8) . "\n• **Framework:** " . ($syl['creditsFramework'] ?? 'GTU NEP 2020') . "\n• **Status:** " . ($syl['scraperStatus'] ?? 'Online'),
                'highlights' => [
                    ['label' => 'Semesters', 'value' => (string)($syl['semestersCovered'] ?? 8)],
                    ['label' => 'Framework', 'value' => 'GTU NEP 2020'],
                ],
                'suggestions' => ['Upcoming holidays', 'Portal summary'],
            ];
        }

        $holidays = array_map(fn($h) => "• **{$h['name']}** — {$h['date']} ({$h['day']}, {$h['type']})", $cal['upcomingHolidays'] ?? []);
        $meeting = $cal['nextMeeting'] ?? [];

        $answer = "**Academic Calendar ({$cal['termName']})**\n"
            . "• **Term Progress:** {$cal['termWeeksElapsed']}/{$cal['termWeeksTotal']} weeks ({$cal['termPercent']}%)\n"
            . "• **Weekly Review:** " . ($meeting['name'] ?? 'Weekly Review') . " — " . ($meeting['day'] ?? '') . " at " . ($meeting['time'] ?? '') . " (" . ($meeting['venue'] ?? '') . ")\n\n"
            . "**Upcoming Holidays:**\n" . implode("\n", $holidays);

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Term Progress', 'value' => ($cal['termPercent'] ?? 0) . '%'],
                ['label' => 'Total Holidays', 'value' => (string)($cal['totalHolidays'] ?? 0)],
            ],
            'suggestions' => ['Syllabus & exam papers', 'Portal summary'],
        ];
    }

    private static function handleStudentDivisionsQuery(array $studentCache, array $dashboard): array
    {
        $sd = $dashboard['moduleSummaries']['studentDivisions'] ?? [];
        $sheets = $studentCache['SheetNames'] ?? ($sd['sampleDivisions'] ?? []);
        $sample = implode(', ', array_slice($sheets, 0, 12));

        $answer = "**Student Timetable & Divisions**\n"
            . "• **Total Active Divisions:** " . ($sd['totalDivisions'] ?? count($sheets)) . " (B.Tech: {$sd['btechCount']}, Diploma: {$sd['diplomaCount']}, M.Tech: {$sd['mtechCount']})\n"
            . "• **Shifts:** Morning ({$sd['morningShiftCount']}) | Afternoon ({$sd['afternoonShiftCount']}) | Lab Batches: {$sd['totalLabBatches']}\n"
            . "• **Sample Divisions:** {$sample}";

        return [
            'answer' => $answer,
            'highlights' => [
                ['label' => 'Divisions', 'value' => (string)($sd['totalDivisions'] ?? count($sheets))],
                ['label' => 'Lab Batches', 'value' => (string)($sd['totalLabBatches'] ?? 0)],
            ],
            'suggestions' => ["Today's active lectures", 'Portal summary'],
        ];
    }

    private static function handleRolesQuery(array $rolesConfig, array $users): array
    {
        $roles = $rolesConfig['roles'] ?? [];
        $modules = $rolesConfig['modules'] ?? [];
        $lines = [];
        foreach ($roles as $key => $r) {
            $permCount = in_array('*', $r['permissions'] ?? [], true) ? 'All (*)' : count($r['permissions'] ?? []);
            $lines[] = "• **{$r['name']}** (`{$key}`) — {$permCount} permissions";
        }

        return [
            'answer' => "**Roles & Permissions Governance**\n"
                . count($roles) . " roles across " . count($modules) . " modules.\n\n" . implode("\n", $lines),
            'highlights' => [
                ['label' => 'Roles', 'value' => (string)count($roles)],
                ['label' => 'Modules', 'value' => (string)count($modules)],
            ],
            'suggestions' => ['Portal summary', 'How many faculty?'],
        ];
    }

    // ── Helpers ──

    private static function findMatchingFaculty(string $qLower, array $users, array $timetable): ?array
    {
        foreach ($users as $u) {
            $initials = strtolower(trim($u['initials'] ?? ''));
            $username = strtolower(trim($u['username'] ?? ''));
            $name = strtolower(trim($u['name'] ?? ''));
            $cleanName = trim(str_replace(['prof.', 'dr.', 'mr.', 'ms.', 'mrs.'], '', $name));

            if (($initials !== '' && preg_match('/\b' . preg_quote($initials, '/') . '\b/i', $qLower)) ||
                ($username !== '' && strlen($username) > 2 && strpos($qLower, $username) !== false) ||
                ($cleanName !== '' && strlen($cleanName) > 3 && strpos($qLower, $cleanName) !== false)) {
                $ttKey = '';
                foreach ($timetable as $k => $v) {
                    if (strcasecmp($k, $initials) === 0 || strcasecmp($v['initials'] ?? '', $initials) === 0) {
                        $ttKey = $k;
                        break;
                    }
                }
                return ['user' => $u, 'ttKey' => $ttKey];
            }
        }

        foreach ($timetable as $k => $v) {
            if (preg_match('/\b' . preg_quote(strtolower($k), '/') . '\b/i', $qLower)) {
                return ['user' => [], 'ttKey' => $k];
            }
        }

        return null;
    }

    private static function isGeneralListQuery(string $qLower): bool
    {
        return self::containsAny($qLower, ['how many', 'list all', 'all faculty', 'portal summary']);
    }

    private static function detectDayKey(string $qLower): ?string
    {
        $map = [
            'monday' => 'MON', 'mon' => 'MON',
            'tuesday' => 'TUE', 'tue' => 'TUE',
            'wednesday' => 'WED', 'wed' => 'WED',
            'thursday' => 'THU', 'thu' => 'THU',
            'friday' => 'FRI', 'fri' => 'FRI',
            'saturday' => 'SAT', 'sat' => 'SAT',
        ];
        foreach ($map as $word => $key) {
            if (preg_match('/\b' . $word . '\b/i', $qLower)) {
                return $key;
            }
        }
        return null;
    }

    private static function isTimeInRange(string $rangeStr, int $nowMinutes): bool
    {
        if (!preg_match('/(\d{1,2}):(\d{2})\s*(?:to|-)\s*(\d{1,2}):(\d{2})/i', $rangeStr, $m)) {
            if (!preg_match('/(\d{1,2}):(\d{2})\s+(\d{1,2}):(\d{2})/', $rangeStr, $m)) {
                return false;
            }
        }
        $startH = (int)$m[1];
        $startM = (int)$m[2];
        $endH = (int)$m[3];
        $endM = (int)$m[4];

        // Academic timetable hours 01:00..06:59 are PM (13:00..18:59)
        if ($startH >= 1 && $startH <= 6) $startH += 12;
        if ($endH >= 1 && $endH <= 6) $endH += 12;

        $startTotal = $startH * 60 + $startM;
        $endTotal = $endH * 60 + $endM;

        return $nowMinutes >= $startTotal && $nowMinutes < $endTotal;
    }

    private static function containsAny(string $haystack, array $needles): bool
    {
        foreach ($needles as $n) {
            if (strpos($haystack, $n) !== false) {
                return true;
            }
        }
        return false;
    }

    private static function loadJson(string $path): array
    {
        if (!file_exists($path)) {
            return [];
        }
        $data = json_decode(file_get_contents($path), true);
        return is_array($data) ? $data : [];
    }
}

