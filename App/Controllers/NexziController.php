<?php
namespace App\Controllers;

use Core\Controller;
use Core\Auth;
use App\Services\NexziAiService;

class NexziController extends Controller
{
    /**
     * Enforce authentication and dashboard.nexzi_ai permission for JSON API endpoints.
     */
    private function guardApiPermission(): ?array
    {
        header('Content-Type: application/json; charset=utf-8');
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');

        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
            exit(0);
        }

        if (!Auth::isAuthenticated()) {
            $this->json(['success' => false, 'error' => 'Authentication required.'], 401);
            return null;
        }

        if (!Auth::can('dashboard.nexzi_ai')) {
            $this->json([
                'success' => false,
                'error'   => 'Access Denied: You do not have permission [dashboard.nexzi_ai] to use Nexzi AI Assistant.'
            ], 403);
            return null;
        }

        return Auth::user();
    }

    /**
     * GET /api/nexzi/summary
     * Returns starter greeting, quick stats, and suggested prompts.
     */
    public function summary(): void
    {
        $user = $this->guardApiPermission();
        if ($user === null) {
            return;
        }

        $data = NexziAiService::getStarterSummary($user);
        $this->json([
            'success' => true,
            'data'    => $data
        ]);
    }

    /**
     * POST /api/nexzi/ask
     * Processes a user question and returns live portal information.
     */
    public function ask(): void
    {
        $user = $this->guardApiPermission();
        if ($user === null) {
            return;
        }

        $raw = file_get_contents('php://input');
        $input = json_decode($raw, true);
        if (!is_array($input)) {
            $input = $_POST;
        }

        $question = trim((string)($input['question'] ?? ''));
        if ($question === '') {
            $this->json([
                'success' => false,
                'error'   => 'Please enter a question for Nexzi AI.'
            ], 400);
            return;
        }

        $result = NexziAiService::answer($question, $user);

        $this->json([
            'success' => true,
            'data'    => $result
        ]);
    }
}

