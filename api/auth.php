<?php
session_start();
include 'db.php';

header('Content-Type: application/json');

$action = $_POST['action'] ?? '';

if ($action == 'login') {
    $email = $conn->real_escape_string($_POST['email']);
    $password = $_POST['password'];

    // Check admin first
    $admin_query = "SELECT * FROM admins WHERE email = '$email' OR username = '$email'";
    $admin_result = $conn->query($admin_query);

    if ($admin_result && $admin_result->num_rows > 0) {
        $admin = $admin_result->fetch_assoc();
        // Assuming plain text if hash doesn't match, or standard password_verify
        if (password_verify($password, $admin['password']) || $password == $admin['password']) {
            $_SESSION['role'] = 'admin';
            $_SESSION['admin_id'] = $admin['admin_id'] ?? $admin['id'];
            $_SESSION['name'] = $admin['name'] ?? 'Admin';
            echo json_encode(['status' => 'success', 'role' => 'admin']);
            exit;
        }
    }

    // Check user
    $user_query = "SELECT * FROM users WHERE email = '$email'";
    $user_result = $conn->query($user_query);

    if ($user_result && $user_result->num_rows > 0) {
        $user = $user_result->fetch_assoc();
        if (password_verify($password, $user['password']) || $password == $user['password']) {
            $_SESSION['role'] = 'user';
            $_SESSION['user_id'] = $user['user_id'];
            $_SESSION['name'] = $user['name'];
            $_SESSION['email'] = $user['email'];
            $_SESSION['address'] = $user['address'];
            $_SESSION['phone'] = $user['phone'];
            echo json_encode(['status' => 'success', 'role' => 'user', 'user' => $user]);
            exit;
        }
    }

    echo json_encode(['status' => 'error', 'message' => 'Invalid email or password']);
} elseif ($action == 'register') {
    $name = $conn->real_escape_string($_POST['name']);
    $email = $conn->real_escape_string($_POST['email']);
    $phone = $conn->real_escape_string($_POST['phone']);
    $address = $conn->real_escape_string($_POST['address']);
    $password = password_hash($_POST['password'], PASSWORD_DEFAULT);

    $check_email = "SELECT * FROM users WHERE email = '$email'";
    if ($conn->query($check_email)->num_rows > 0) {
        echo json_encode(['status' => 'error', 'message' => 'Email already registered']);
        exit;
    }

    $insert = "INSERT INTO users (name, email, phone, address, password) VALUES ('$name', '$email', '$phone', '$address', '$password')";
    if ($conn->query($insert)) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Registration failed: ' . $conn->error]);
    }
} elseif ($action == 'logout') {
    session_destroy();
    echo json_encode(['status' => 'success']);
} elseif ($action == 'check_session') {
    if (isset($_SESSION['role'])) {
        echo json_encode([
            'status' => 'success',
            'role' => $_SESSION['role'],
            'user' => [
                'user_id' => $_SESSION['user_id'] ?? null,
                'name' => $_SESSION['name'],
                'email' => $_SESSION['email'] ?? null,
                'address' => $_SESSION['address'] ?? null,
                'phone' => $_SESSION['phone'] ?? null
            ]
        ]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Not logged in']);
    }
}
?>