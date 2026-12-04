<!doctype html>
<html lang="en" data-theme="system">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="supabase-url" content="{{ config('services.supabase.url') }}">
    <meta name="google-auth-direct" content="{{ config('services.google.client_id') && config('services.google.client_secret') ? '1' : '' }}">
    <meta name="description" content="Explore our car wash services and reserve a time online.">
    <title>Spade Car Wash</title>
    <meta name="theme-color" content="#f2f5ff">
    <link rel="icon" type="image/svg+xml" href="/spade-icon.svg">
    <link rel="preload" as="image" href="/spade-car-wash-transparent.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    @viteReactRefresh
    @vite('resources/js/customer/app.jsx')
</head>
<body><div id="root"></div></body>
</html>
