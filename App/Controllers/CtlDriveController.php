<?php
namespace App\Controllers;

use Core\Controller;
use Core\Auth;

class CtlDriveController extends Controller
{
    private string $jsonFile;

    public function __construct()
    {
        $dir = (defined('BASE_PATH') ? BASE_PATH : dirname(__DIR__, 2)) . '/uploads/ctldrive';
        if (!is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }
        $this->jsonFile = $dir . '/records.json';
        if (!file_exists($this->jsonFile)) {
            file_put_contents($this->jsonFile, json_encode([], JSON_PRETTY_PRINT));
        }
    }

    /**
     * Render the Saved Drive Scan Summaries Directory (Index Page)
     */
    public function index(): void
    {
        Auth::requirePermission('ctldrive.view', 'Drive Folder Scanner');
        $records = $this->getRecordsData();
        $user = Auth::user();
        $canViewAll = Auth::canViewAllFaculty();

        if (!$canViewAll) {
            $records = $this->filterRecordsForUser($records, $user);
        }

        // Sort newest scan first
        usort($records, static function (array $a, array $b): int {
            $tA = strtotime($a['scannedAt'] ?? $a['scanDate'] ?? '') ?: 0;
            $tB = strtotime($b['scannedAt'] ?? $b['scanDate'] ?? '') ?: 0;
            return $tB <=> $tA;
        });

        $this->view('ctldrive.index', [
            'records'      => $records,
            'canViewAll'   => $canViewAll,
            'currentUser'  => $user,
            'canScan'      => Auth::can('ctldrive.scan'),
            'canDownload'  => Auth::can('ctldrive.download'),
            'canSendEmail' => Auth::can('ctldrive.send_email'),
        ]);
    }

    /**
     * Render the Live Google Drive Scanner & Batch Auto-Scan Workspace (Create Page)
     */
    public function create(): void
    {
        Auth::requirePermission('ctldrive.view', 'Drive Scanner Workspace');
        $this->view('ctldrive.create', [
            'currentUser' => Auth::user(),
            'canViewAll'  => Auth::canViewAllFaculty(),
        ]);
    }

    /**
     * API Endpoint: GET, POST (upsert), DELETE for date-wise scan summaries in JSON
     */
    public function records(): void
    {
        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

        if ($method === 'OPTIONS') {
            http_response_code(200);
            header('Access-Control-Allow-Origin: *');
            header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
            header('Access-Control-Allow-Headers: Content-Type');
            exit;
        }

        $rawInput = file_get_contents('php://input');
        $input = json_decode($rawInput, true);
        if (!is_array($input) && !empty($_POST)) {
            $input = $_POST;
        }

        $isDelete = ($method === 'DELETE');
        if ($method === 'POST' && (
            ($_GET['action'] ?? '') === 'delete' ||
            (isset($input['action']) && $input['action'] === 'delete') ||
            (isset($input['_method']) && strtoupper((string)$input['_method']) === 'DELETE')
        )) {
            $isDelete = true;
        }

        // ── DELETE ──
        if ($isDelete) {
            Auth::requirePermission('ctldrive.view', 'Delete Drive Scan Summary');
            $id = (string)($_GET['id'] ?? ($input['id'] ?? ''));
            if ($id === '') {
                $this->json(['success' => false, 'error' => 'Missing record id.'], 400);
                return;
            }

            $records = $this->getRecordsData();
            $user = Auth::user();
            $canViewAll = Auth::canViewAllFaculty();
            $found = false;

            $filtered = [];
            foreach ($records as $rec) {
                if (($rec['id'] ?? '') === $id) {
                    if (!$canViewAll && !$this->isRecordOwnedByUser($rec, $user)) {
                        $this->json(['success' => false, 'error' => 'Forbidden: You cannot delete another faculty record.'], 403);
                        return;
                    }
                    $found = true;
                    continue;
                }
                $filtered[] = $rec;
            }

            if (!$found) {
                $this->json(['success' => false, 'error' => 'Record not found.'], 404);
                return;
            }

            $this->saveRecordsSafely($filtered);
            $this->json(['success' => true, 'message' => 'Record deleted.']);
            return;
        }

        // ── POST: Upsert person's date-wise scan summary (or array of summaries) ──
        if ($method === 'POST') {
            Auth::requirePermission('ctldrive.scan', 'Save Drive Scan Summary');
            if (!is_array($input)) {
                $this->json(['success' => false, 'error' => 'Invalid JSON payload.'], 400);
                return;
            }

            $items = isset($input['records']) && is_array($input['records']) ? $input['records'] : [$input];
            $records = $this->getRecordsData();
            $user = Auth::user();
            $savedIds = [];

            foreach ($items as $item) {
                if (!is_array($item)) continue;

                $scanDate = trim((string)($item['scanDate'] ?? date('Y-m-d')));
                if ($scanDate === '') $scanDate = date('Y-m-d');

                $facultyId = trim((string)($item['facultyId'] ?? ''));
                $email = strtolower(trim((string)($item['email'] ?? '')));
                $facultyName = trim((string)($item['facultyName'] ?? 'Unknown Faculty'));
                $keyPart = $facultyId !== '' ? $facultyId : ($email !== '' ? md5($email) : md5($facultyName));
                $recordId = trim((string)($item['id'] ?? ($scanDate . '_' . $keyPart)));

                $normalized = [
                    'id'              => $recordId,
                    'scanDate'        => $scanDate,
                    'scannedAt'       => trim((string)($item['scannedAt'] ?? date('Y-m-d H:i:s'))),
                    'facultyId'       => $facultyId,
                    'facultyName'     => $facultyName,
                    'initials'        => strtoupper(trim((string)($item['initials'] ?? ''))),
                    'email'           => $email,
                    'department'      => trim((string)($item['department'] ?? '')),
                    'folderId'        => trim((string)($item['folderId'] ?? '')),
                    'folderName'      => trim((string)($item['folderName'] ?? '')),
                    'totalFolders'    => (int)($item['totalFolders'] ?? 0),
                    'totalDocs'       => (int)($item['totalDocs'] ?? 0),
                    'nonEmptyFolders' => (int)($item['nonEmptyFolders'] ?? 0),
                    'emptyFolders'    => (int)($item['emptyFolders'] ?? 0),
                    'emailSent'       => (bool)($item['emailSent'] ?? false),
                    'emailStatus'     => trim((string)($item['emailStatus'] ?? 'Not Sent')),
                    'details'         => is_array($item['details'] ?? null) ? $item['details'] : [],
                    'savedBy'         => [
                        'id'       => $user['id'] ?? '',
                        'name'     => $user['name'] ?? '',
                        'username' => $user['username'] ?? '',
                        'role'     => Auth::userRole(),
                    ],
                ];

                $replaced = false;
                foreach ($records as $idx => $existing) {
                    if (($existing['id'] ?? '') === $recordId) {
                        $records[$idx] = $normalized;
                        $replaced = true;
                        break;
                    }
                }
                if (!$replaced) {
                    $records[] = $normalized;
                }
                $savedIds[] = $recordId;
            }

            if (!$this->saveRecordsSafely($records)) {
                $this->json(['success' => false, 'error' => 'Failed to write JSON file.'], 500);
                return;
            }

            $this->json(['success' => true, 'savedIds' => $savedIds, 'count' => count($savedIds)]);
            return;
        }

        // ── GET: List records filtered by role + optional date/dept ──
        Auth::requirePermission('ctldrive.view', 'View Drive Scan Summaries');
        $records = $this->getRecordsData();
        $user = Auth::user();
        $canViewAll = Auth::canViewAllFaculty();

        if (!$canViewAll) {
            $records = $this->filterRecordsForUser($records, $user);
        }

        $dateFilter = trim((string)($_GET['date'] ?? ''));
        $deptFilter = strtoupper(trim((string)($_GET['dept'] ?? '')));

        if ($dateFilter !== '') {
            $records = array_values(array_filter($records, static fn($r) => ($r['scanDate'] ?? '') === $dateFilter));
        }
        if ($deptFilter !== '' && $deptFilter !== 'ALL') {
            $records = array_values(array_filter($records, static function ($r) use ($deptFilter) {
                $d = strtoupper((string)($r['department'] ?? ''));
                return $d === $deptFilter || str_contains($d, $deptFilter);
            }));
        }

        usort($records, static function (array $a, array $b): int {
            $tA = strtotime($a['scannedAt'] ?? $a['scanDate'] ?? '') ?: 0;
            $tB = strtotime($b['scannedAt'] ?? $b['scanDate'] ?? '') ?: 0;
            return $tB <=> $tA;
        });

        $this->json([
            'success'    => true,
            'canViewAll' => $canViewAll,
            'records'    => $records,
        ]);
    }

    /**
     * Filter records to only those belonging to the logged-in faculty user.
     */
    private function filterRecordsForUser(array $records, ?array $user): array
    {
        if (!$user) return [];
        return array_values(array_filter($records, fn($rec) => $this->isRecordOwnedByUser($rec, $user)));
    }

    private function isRecordOwnedByUser(array $record, ?array $user): bool
    {
        if (!$user) return false;

        $userId       = strtolower(trim((string)($user['id'] ?? '')));
        $userEmail    = strtolower(trim((string)($user['email'] ?? '')));
        $userInitials = strtoupper(trim((string)($user['initials'] ?? '')));
        $userName     = strtolower(trim((string)($user['name'] ?? '')));

        $rId       = strtolower(trim((string)($record['facultyId'] ?? '')));
        $rEmail    = strtolower(trim((string)($record['email'] ?? '')));
        $rInitials = strtoupper(trim((string)($record['initials'] ?? '')));
        $rName     = strtolower(trim((string)($record['facultyName'] ?? '')));

        if ($userId !== '' && $rId !== '' && $rId === $userId) return true;
        if ($userEmail !== '' && $rEmail !== '' && $rEmail === $userEmail) return true;
        if ($userInitials !== '' && $rInitials !== '' && $rInitials === $userInitials) return true;
        if ($userName !== '' && $rName !== '' && (str_contains($rName, $userName) || str_contains($userName, $rName))) return true;

        return false;
    }

    private function getRecordsData(): array
    {
        if (file_exists($this->jsonFile)) {
            $content = file_get_contents($this->jsonFile);
            $data = json_decode((string)$content, true);
            if (is_array($data)) {
                return $data;
            }
        }
        return [];
    }

    private function saveRecordsSafely(array $records): bool
    {
        $json = json_encode(array_values($records), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        return (bool)file_put_contents($this->jsonFile, (string)$json, LOCK_EX);
    }
}
