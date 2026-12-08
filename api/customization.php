<?php
session_start();
include 'db.php';

header('Content-Type: application/json');

if (!isset($_SESSION['role'])) {
    echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
    exit;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';

if ($action === 'add' && $_SESSION['role'] === 'user') {
    $user_id = $_SESSION['user_id'];
    $shape = $conn->real_escape_string($_POST['shape']);
    $flavour = $conn->real_escape_string($_POST['flavour']);
    $kg = floatval($_POST['kg']);
    $quantity = intval($_POST['quantity']);
    $required_date = $conn->real_escape_string($_POST['required_date']);
    $tiers = intval($_POST['tiers']);
    $message = $conn->real_escape_string($_POST['message']);
    $theme = $conn->real_escape_string($_POST['theme']);
    $toppings = $conn->real_escape_string($_POST['toppings']);
    $status = 'Pending';

    $sample_image = '';
    if (isset($_FILES['sample_image']) && $_FILES['sample_image']['error'] === 0) {
        if (!is_dir('../uploads')) {
            mkdir('../uploads', 0777, true);
        }
        $ext = pathinfo($_FILES['sample_image']['name'], PATHINFO_EXTENSION);
        $imageName = time() . '_' . rand(1000, 9999) . '.' . $ext;
        $dest = '../uploads/' . $imageName;
        if (move_uploaded_file($_FILES['sample_image']['tmp_name'], $dest)) {
            $sample_image = 'uploads/' . $imageName;
        }
    }

    $query = "INSERT INTO customization (user_id, shape, flavour, kg, quantity, required_date, tiers, message, theme, toppings, sample_image, status) 
              VALUES ($user_id, '$shape', '$flavour', $kg, $quantity, '$required_date', $tiers, '$message', '$theme', '$toppings', '$sample_image', '$status')";

    if ($conn->query($query)) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => $conn->error]);
    }
} elseif ($action === 'get') {
    $customizations = [];
    if ($_SESSION['role'] === 'admin') {
        $query = "SELECT * FROM customization";
    } else {
        $user_id = $_SESSION['user_id'];
        $query = "SELECT * FROM customization WHERE user_id = $user_id";
    }

    $res = $conn->query($query);
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $customizations[] = $row;
        }
    }
    echo json_encode(['status' => 'success', 'customizations' => $customizations]);
} elseif ($action === 'update_status' && $_SESSION['role'] === 'admin') {
    $id = intval($_POST['id']);
    $status = $conn->real_escape_string($_POST['status']);

    // We assume column is `id` or `customization_id`
    $query = "UPDATE customization SET status='$status' WHERE id=$id OR customization_id=$id";

    if ($conn->query($query)) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => $conn->error]);
    }
}
?>