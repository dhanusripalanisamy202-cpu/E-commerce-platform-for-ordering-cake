<?php
session_start();
include 'db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['role'])) {
    echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
    exit;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';

if ($action === 'pay' && $_SESSION['role'] === 'user') {
    $order_id = intval($_POST['order_id']);
    $user_id = $_SESSION['user_id'];
    $amount = floatval($_POST['amount']);
    $payment_method = $conn->real_escape_string($_POST['payment_method']);

    // Validate order exists and belongs to user
    $check = $conn->query("SELECT * FROM orders WHERE order_id = $order_id AND user_id = $user_id");
    if ($check->num_rows === 0) {
        echo json_encode(['status' => 'error', 'message' => 'Invalid order']);
        exit;
    }

    $payment_status = 'Paid';
    $transaction_id = 'TXN' . strtoupper(uniqid());

    $query = "INSERT INTO payments (order_id, user_id, amount, payment_method, payment_status, transaction_id) 
              VALUES ($order_id, $user_id, $amount, '$payment_method', '$payment_status', '$transaction_id')";

    if ($conn->query($query)) {
        // Also update order status to preparing if it was pending
        $conn->query("UPDATE orders SET status = 'Preparing' WHERE order_id = $order_id AND status = 'Pending'");
        echo json_encode(['status' => 'success', 'transaction_id' => $transaction_id]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Payment failed: ' . $conn->error]);
    }
} elseif ($action === 'get_payments' && $_SESSION['role'] === 'admin') {
    $payments = [];
    $res = $conn->query("SELECT * FROM payments ORDER BY payment_id DESC");
    if (!$res) { // Assume standard ID if payment_id doesn't exist
        $res = $conn->query("SELECT * FROM payments");
    }
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $payments[] = $row;
        }
    }
    echo json_encode(['status' => 'success', 'payments' => $payments]);
}
?>