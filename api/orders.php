<?php
session_start();
include 'db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['role'])) {
    echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
    exit;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';

if ($action === 'get') {
    $orders = [];
    if ($_SESSION['role'] === 'admin') {
        $query = "SELECT orders.*, users.name as user_name, users.phone as user_phone, users.address as user_address FROM orders LEFT JOIN users ON orders.user_id = users.user_id ORDER BY order_date DESC";
    } else {
        $user_id = $_SESSION['user_id'];
        $query = "SELECT * FROM orders WHERE user_id = $user_id ORDER BY order_date DESC";
    }

    $res = $conn->query($query);
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $orders[] = $row;
        }
    }
    echo json_encode(['status' => 'success', 'orders' => $orders]);
} elseif ($action === 'add' && $_SESSION['role'] === 'user') {
    $user_id = $_SESSION['user_id'];
    $cake_id = intval($_POST['cake_id']);
    $flavour = $conn->real_escape_string($_POST['flavour']);
    $kg = floatval($_POST['kg']);
    $quantity = intval($_POST['quantity']);
    $message = $conn->real_escape_string($_POST['message']);
    $price = floatval($_POST['price']);
    $amount = floatval($_POST['amount']);
    $order_date = date('Y-m-d H:i:s');
    $status = 'Pending';

    $insert = "INSERT INTO orders (user_id, cake_id, flavour, kg, quantity, message, price, amount, order_date, status) 
               VALUES ($user_id, $cake_id, '$flavour', $kg, $quantity, '$message', $price, $amount, '$order_date', '$status')";

    if ($conn->query($insert)) {
        $order_id = $conn->insert_id;
        echo json_encode(['status' => 'success', 'order_id' => $order_id]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Failed to add order: ' . $conn->error]);
    }
} elseif ($action === 'update_status' && $_SESSION['role'] === 'admin') {
    $order_id = intval($_POST['order_id']);
    $status = $conn->real_escape_string($_POST['status']);

    if ($conn->query("UPDATE orders SET status='$status' WHERE order_id=$order_id")) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => $conn->error]);
    }
}
?>