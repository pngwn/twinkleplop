<?php
$title = "Plants";
$plants = ["fern" => 3, "moss" => 12];
?>
<!doctype html>
<html lang="en">
<head>
  <title><?= htmlspecialchars($title) ?></title>
  <style>
    .count { color: <?= $accent ?? "#0b7285" ?>; }
  </style>
</head>
<body class="<?php echo $dark ? 'dark' : 'light'; ?>">
  <!-- <?php echo "rendered at " . date('H:i'); ?> -->
  <ul>
  <?php foreach ($plants as $name => $count): ?>
    <li data-count="<?= $count ?>"><?= ucfirst($name) ?></li>
  <?php endforeach; ?>
  </ul>
  <input type="checkbox" <?php if ($checked) { echo 'checked'; } ?>>
  <script>
    const total = <?= json_encode(array_sum($plants)) ?>;
    console.log(`total: ${total}`);
  </script>
</body>
</html>
