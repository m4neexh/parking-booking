<?php
session_start();

// Check if user is logged in
if (!isset($_SESSION["loggedin"]) || $_SESSION["loggedin"] !== true) {
    header("location: login.php");
    exit;
}

require_once "config/database.php";

$quantity_change = $notes = "";
$quantity_change_err = "";

// Check if product ID is provided
if (!isset($_GET["id"]) || !is_numeric($_GET["id"])) {
    header("location: products.php");
    exit;
}

$id = $_GET["id"];

// Fetch product details
$sql = "SELECT * FROM products WHERE id = ?";
if ($stmt = mysqli_prepare($conn, $sql)) {
    mysqli_stmt_bind_param($stmt, "i", $param_id);
    $param_id = $id;
    
    if (mysqli_stmt_execute($stmt)) {
        $result = mysqli_stmt_get_result($stmt);
        if (mysqli_num_rows($result) == 1) {
            $product = mysqli_fetch_array($result);
        } else {
            header("location: products.php");
            exit;
        }
    } else {
        echo "Oops! Something went wrong. Please try again later.";
    }
    mysqli_stmt_close($stmt);
}

// Process form data when form is submitted
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Validate quantity change
    if (empty(trim($_POST["quantity_change"]))) {
        $quantity_change_err = "Please enter a quantity.";
    } elseif (!is_numeric($_POST["quantity_change"])) {
        $quantity_change_err = "Please enter a valid number.";
    } else {
        $quantity_change = trim($_POST["quantity_change"]);
    }
    
    // Get notes
    $notes = trim($_POST["notes"]);
    
    // Check input errors before updating database
    if (empty($quantity_change_err)) {
        // Start transaction
        mysqli_begin_transaction($conn);
        
        try {
            // Update product quantity
            $new_quantity = $product["quantity"] + $quantity_change;
            if ($new_quantity < 0) {
                throw new Exception("Insufficient stock. Current quantity: " . $product["quantity"]);
            }
            
            $sql = "UPDATE products SET quantity = ? WHERE id = ?";
            if ($stmt = mysqli_prepare($conn, $sql)) {
                mysqli_stmt_bind_param($stmt, "ii", $new_quantity, $id);
                mysqli_stmt_execute($stmt);
                mysqli_stmt_close($stmt);
            }
            
            // Log the inventory change
            $type = $quantity_change > 0 ? "in" : "out";
            $sql = "INSERT INTO inventory_log (product_id, quantity_change, type, notes) VALUES (?, ?, ?, ?)";
            if ($stmt = mysqli_prepare($conn, $sql)) {
                mysqli_stmt_bind_param($stmt, "iiss", $id, $quantity_change, $type, $notes);
                mysqli_stmt_execute($stmt);
                mysqli_stmt_close($stmt);
            }
            
            // Commit transaction
            mysqli_commit($conn);
            header("location: products.php");
            exit;
        } catch (Exception $e) {
            // Rollback transaction on error
            mysqli_rollback($conn);
            $quantity_change_err = $e->getMessage();
        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Adjust Stock - Inventory Management</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
        <div class="container">
            <a class="navbar-brand" href="#">Inventory Management</a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navbarNav">
                <ul class="navbar-nav me-auto">
                    <li class="nav-item">
                        <a class="nav-link" href="index.php">Dashboard</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link active" href="products.php">Products</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="reports.php">Reports</a>
                    </li>
                </ul>
                <ul class="navbar-nav">
                    <li class="nav-item">
                        <a class="nav-link" href="logout.php">Logout</a>
                    </li>
                </ul>
            </div>
        </div>
    </nav>

    <div class="container mt-4">
        <div class="row justify-content-center">
            <div class="col-md-8">
                <div class="card">
                    <div class="card-header">
                        <h3 class="mb-0">Adjust Stock</h3>
                    </div>
                    <div class="card-body">
                        <div class="mb-4">
                            <h5>Product Details</h5>
                            <p><strong>Name:</strong> <?php echo htmlspecialchars($product["name"]); ?></p>
                            <p><strong>SKU:</strong> <?php echo htmlspecialchars($product["sku"]); ?></p>
                            <p><strong>Current Stock:</strong> <?php echo $product["quantity"]; ?></p>
                        </div>

                        <form action="<?php echo htmlspecialchars($_SERVER["PHP_SELF"] . "?id=" . $id); ?>" method="post">
                            <div class="mb-3">
                                <label for="quantity_change" class="form-label">Quantity Change</label>
                                <div class="input-group">
                                    <input type="number" name="quantity_change" class="form-control <?php echo (!empty($quantity_change_err)) ? 'is-invalid' : ''; ?>" value="<?php echo $quantity_change; ?>">
                                    <span class="input-group-text">units</span>
                                    <div class="invalid-feedback"><?php echo $quantity_change_err; ?></div>
                                </div>
                                <small class="form-text text-muted">
                                    Enter a positive number to add stock, or a negative number to remove stock.
                                </small>
                            </div>
                            
                            <div class="mb-3">
                                <label for="notes" class="form-label">Notes</label>
                                <textarea name="notes" class="form-control" rows="3"><?php echo $notes; ?></textarea>
                                <small class="form-text text-muted">
                                    Optional: Add a note about this stock adjustment (e.g., "Restock from supplier", "Damaged items").
                                </small>
                            </div>
                            
                            <div class="d-grid gap-2">
                                <button type="submit" class="btn btn-primary">Update Stock</button>
                                <a href="products.php" class="btn btn-secondary">Cancel</a>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html> 