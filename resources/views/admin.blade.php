<!doctype html>
<html lang="en" data-theme="system">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="customer-url" content="{{ config('app.customer_url') }}">
    <meta name="description" content="Spade Car Wash administration and staff workspace.">
    <title>Spade Car Wash · Admin &amp; Staff</title>
    <meta name="theme-color" content="#f2f5ff">
    <link rel="icon" type="image/svg+xml" href="/spade-icon.svg">
    <link rel="preload" as="image" href="/spade-car-wash-transparent.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    @viteReactRefresh
    @vite('resources/js/admin/app.jsx')
</head>
<body><div id="root"></div></body>
</html>
