<?php
require_once "config/database.php";

// Default user credentials
$username = "admin";
$password = "admin123"; // This will be hashed

// Hash the password
$hashed_password = password_hash($password, PASSWORD_DEFAULT);

// Check if user already exists
$sql = "SELECT id FROM users WHERE username = ?";
if ($stmt = mysqli_prepare($conn, $sql)) {
    mysqli_stmt_bind_param($stmt, "s", $username);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_store_result($stmt);
    
    if (mysqli_stmt_num_rows($stmt) == 0) {
        // Insert new user
        $sql = "INSERT INTO users (username, password) VALUES (?, ?)";
        if ($stmt = mysqli_prepare($conn, $sql)) {
            mysqli_stmt_bind_param($stmt, "ss", $username, $hashed_password);
            if (mysqli_stmt_execute($stmt)) {
                echo "Default user created successfully!<br>";
                echo "Username: admin<br>";
                echo "Password: admin123<br>";
                echo "<a href='index.php'>Go to Login</a>";
            } else {
                echo "Error creating user.";
            }
        }
    } else {
        echo "User already exists.<br>";
        echo "<a href='index.php'>Go to Login</a>";
    }
}
?> 