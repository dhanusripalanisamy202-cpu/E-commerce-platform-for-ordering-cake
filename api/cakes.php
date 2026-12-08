<?php
session_start();
include 'db.php';

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? $_POST['action'] ?? '';

if ($method === 'GET') {
    $cakes = [];
    $result = $conn->query("SELECT * FROM cakes");
    while ($row = $result->fetch_assoc()) {
        $cakes[] = $row;
    }
    echo json_encode(['status' => 'success', 'cakes' => $cakes]);
} elseif ($method === 'POST') {
    if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
        echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
        exit;
    }

    if ($action === 'add') {
        $flavour = $conn->real_escape_string($_POST['flavour']);
        $description = $conn->real_escape_string($_POST['description']);
        $price = floatval($_POST['price']);

        $image = '';
        if (isset($_FILES['image']) && $_FILES['image']['error'] === 0) {
            if (!is_dir('../uploads')) {
                mkdir('../uploads', 0777, true);
            }
            $ext = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
            $imageName = time() . '_' . rand(1000, 9999) . '.' . $ext;
            $dest = '../uploads/' . $imageName;
            if (move_uploaded_file($_FILES['image']['tmp_name'], $dest)) {
                $image = 'uploads/' . $imageName;
            }
        }

        $query = "INSERT INTO cakes (flavour, description, price, image) VALUES ('$flavour', '$description', $price, '$image')";
        if ($conn->query($query)) {
            echo json_encode(['status' => 'success']);
        } else {
            echo json_encode(['status' => 'error', 'message' => $conn->error]);
        }
    } elseif ($action === 'edit') {
        $id = intval($_POST['cake_id']);
        $flavour = $conn->real_escape_string($_POST['flavour']);
        $description = $conn->real_escape_string($_POST['description']);
        $price = floatval($_POST['price']);

        $updateQ = "UPDATE cakes SET flavour='$flavour', description='$description', price=$price";

        if (isset($_FILES['image']) && $_FILES['image']['error'] === 0) {
            if (!is_dir('../uploads')) {
                mkdir('../uploads', 0777, true);
            }
            $ext = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
            $imageName = time() . '_' . rand(1000, 9999) . '.' . $ext;
            $dest = '../uploads/' . $imageName;
            if (move_uploaded_file($_FILES['image']['tmp_name'], $dest)) {
                $image = 'uploads/' . $imageName;
                $updateQ .= ", image='$image'";
            }
        }
        $updateQ .= " WHERE cake_id=$id";

        if ($conn->query($updateQ)) {
            echo json_encode(['status' => 'success']);
        } else {
            echo json_encode(['status' => 'error', 'message' => $conn->error]);
        }
    } elseif ($action === 'delete') {
        $id = intval($_POST['cake_id']);
        if ($conn->query("DELETE FROM cakes WHERE cake_id=$id")) {
            echo json_encode(['status' => 'success']);
        } else {
            echo json_encode(['status' => 'error', 'message' => $conn->error]);
        }
    }
}
?>