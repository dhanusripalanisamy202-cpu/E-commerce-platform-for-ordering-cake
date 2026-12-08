<?php
$host = 'localhost';
$user = 'root';
$pass = ''; // default XAMPP
$db = 'cake_shop';

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    die(json_encode(["status" => "error", "message" => "Connection failed: " . $conn->connect_error]));
}
?>
