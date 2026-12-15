<?php
/**
 * GMIU IT Department — Secure Application Configuration File
 * Protects credentials and API parameters from direct web exposure.
 */

if (!defined('SECURE_ACCESS')) {
    define('SECURE_ACCESS', true);
}

return [
    // IT Department Gmail SMTP credentials
    'smtp_email' => 'adminit@gmiu.edu.in',
    'smtp_password' => 'gevb rfuj sxoj lwwc',

    // CE Department Gmail SMTP credentials
    'smtp_email_ce' => 'admincecse@gmiu.edu.in',
    'smtp_password_ce' => 'wrws fjmw sqig bxxn',

    // Login OTP Authentication Toggle
    // 1 = Enabled: Requires 6-digit email OTP verification before dashboard access
    // 0 = Disabled: Direct login with email & password, no OTP sent, redirects directly to dashboard
    'loginn_otp' => 1,

    'mail_enabled' => 1, // Toggle: 1 to enable email system, 0 to disable
    'zero_mail_enabled' => 1, // Toggle: 1 to enable email for zero student report, 0 to disable
    'otp_enabled' => 0, // Toggle: 1 to require 6-digit email OTP verification before submitting report, 0 to bypass
   
    
    'ctl_excel_server_error' => 0, // Toggle: 1 to simulate Server Error after Excel upload in CTL activity, 0 to process normally




    // Google Sheets Apps Script Web App URLs 
    'sheets_webapp_url' => 'https://script.google.com/macros/s/AKfycbzgEUHcbbF7k5gp8RyEJxwzPiUeTeu6wLIZOPbNn-ALnsGPPzyNEKVx9q5ZnHKESHEUxA/exec',
    'zero_sheets_webapp_url' => 'https://script.google.com/macros/s/AKfycbw1zMUC-u2HP1S1ld58Dc4HtIEqWTrcR8h1G0wNfc6bod2KW3rX9knynzW99c2z0oWf/exec',
    'sheets_tab_name' => '2026-27 EVEN',
    'zero_sheets_tab_name' => '2026-27 EVEN',
    'mail_tracking_webapp_url' => 'https://script.google.com/macros/s/AKfycbwAJoWNmmuaGA4lJo-ctUrlW_-cfbSRC6DUl4qWfTvn5F20FgkoVqdV3OyHn1Ds6dq1bg/exec', // Google Apps Script Web App URL for Email Audit Logs

    // Auto-Sync Configuration (Background Google Sheets Live Sync)
    'student_timetable_webapp_url' => 'https://script.google.com/macros/s/AKfycby5yeTrt5piGKzvwV0UCoV5eHkzvuBETo9mCn5YWSL0W-mt_06jq3BgmVV0l69rBHM/exec',
    'faculty_timetable_webapp_url' => 'https://script.google.com/macros/s/AKfycbzQX2jaQ2BQEFkKefKdSurJK6etBRmfZXrj7zg1-5TOOOyeV-m6dx4MYfP3_zBaP08CuA/exec',

    'auto_sync_enabled' => 1, // Toggle: 1 to enable automatic background live sheet sync, 0 to disable
    'auto_sync_interval' => 300, // Auto-sync interval in seconds (default: 60)

    // Production Portal URL used in outgoing emails (prevents localhost links when sent from local XAMPP)
    'portal_url' => 'https://engineering.gt.tc',
];
