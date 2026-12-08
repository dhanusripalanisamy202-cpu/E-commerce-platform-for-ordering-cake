<?php
session_start();
include 'db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
    exit;
}

$action = $_GET['action'] ?? '';

if ($action == 'dashboard_stats') {
    $stats = [];

    $users = $conn->query("SELECT COUNT(*) AS total FROM users")->fetch_assoc();
    $stats['total_users'] = $users['total'];

    $cakes = $conn->query("SELECT COUNT(*) AS total FROM cakes")->fetch_assoc();
    $stats['total_cakes'] = $cakes['total'];

    $orders = $conn->query("SELECT COUNT(*) AS total FROM orders")->fetch_assoc();
    $stats['total_orders'] = $orders['total'];

    $pending = $conn->query("SELECT COUNT(*) AS total FROM orders WHERE status = 'Pending'")->fetch_assoc();
    $stats['pending_orders'] = $pending['total'] ?? 0;

    $paid = $conn->query("SELECT COUNT(*) AS total FROM payments WHERE payment_status = 'Paid'")->fetch_assoc();
    $stats['paid_orders'] = $paid['total'] ?? 0;

    $delivered = $conn->query("SELECT COUNT(*) AS total FROM orders WHERE status = 'Delivered'")->fetch_assoc();
    $stats['delivered_orders'] = $delivered['total'] ?? 0;

    echo json_encode(['status' => 'success', 'stats' => $stats]);
} elseif ($action == 'get_users') {
    $users = [];
    $res = $conn->query("SELECT user_id, name, email, phone, address FROM users");
    while ($row = $res->fetch_assoc()) {
        $users[] = $row;
    }
    echo json_encode(['status' => 'success', 'users' => $users]);
} elseif ($action == 'delete_user') {
    $id = intval($_POST['user_id']);
    if ($conn->query("DELETE FROM users WHERE user_id = $id")) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => $conn->error]);
    }
} elseif ($action == 'get_employees') {
    $employees = [];
    // assumed fields: employee_id, name, phone, address, role, work_status
    // prompt says: use employees table. Fields: name, phone, address, role (baker or delivery), work_status
    $res = $conn->query("SELECT id as employee_id, name, phone, address, role, work_status FROM employees");
    if (!$res) {
        $res = $conn->query("SELECT * FROM employees");
    }
    while ($row = $res->fetch_assoc()) {
        $employees[] = $row;
    }
    echo json_encode(['status' => 'success', 'employees' => $employees]);
}
?>