<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="customer-url" content="{{ env('CUSTOMER_APP_URL', 'http://127.0.0.1:8000') }}">
    <meta name="description" content="Spade Car Wash administration and staff workspace.">
    <title>Spade Car Wash · Admin &amp; Staff</title>
    <meta name="theme-color" content="#f2f5ff">
    <link rel="icon" type="image/svg+xml" href="/spade-icon.svg">
    @viteReactRefresh
    @vite('resources/js/admin/app.jsx')
</head>
<body><div id="root"></div></body>
</html>
