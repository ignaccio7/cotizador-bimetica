@php
    $code = trim($__env->yieldContent('code', '404'));
    $title = trim($__env->yieldContent('title', 'Página no encontrada'));
    $heading = trim($__env->yieldContent('heading', $title));
    $message = trim($__env->yieldContent('message', 'No pudimos encontrar el recurso que estás buscando.'));
    $badge = trim($__env->yieldContent('badge', 'AVISO DEL SISTEMA'));
    $dashboardUrl = \Illuminate\Support\Facades\Route::has('dashboard') ? route('dashboard') : url('/dashboard');
    $appearance = request()->cookie('appearance', 'system');
@endphp
<!DOCTYPE html>
<html lang="es" class="{{ $appearance === 'dark' ? 'dark' : '' }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $code }} · {{ $title }} | BIMETICA</title>
    <link rel="icon" href="/logo-bimetica.ico?v=1" type="image/x-icon" sizes="any">
    <link rel="shortcut icon" href="/logo-bimetica.ico?v=1" type="image/x-icon">
    <link rel="apple-touch-icon" href="/logo-bimetica.jpeg">
    <script>
        (function () {
            var appearance = @json($appearance);
            if (appearance === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                document.documentElement.classList.add('dark');
            }
        })();
    </script>
    <style>
        *, *::before, *::after { box-sizing: border-box; }
        :root {
            --bg-page: #f1f5f9;
            --bg-grid: rgba(0, 62, 101, 0.055);
            --bg-card: #ffffff;
            --border-card: #e2e8f0;
            --text-main: #0f172a;
            --text-muted: #475569;
            --btn-sec-bg: #f8fafc;
            --btn-sec-border: #cbd5e1;
            --btn-sec-text: #1e293b;
            --btn-sec-hover: #f1f5f9;
            --code-ghost: rgba(0, 62, 101, 0.06);
        }
        html.dark {
            --bg-page: #040d1a;
            --bg-grid: rgba(251, 173, 3, 0.05);
            --bg-card: #0a192f;
            --border-card: #1e3350;
            --text-main: #f8fafc;
            --text-muted: #94a3b8;
            --btn-sec-bg: #0f2440;
            --btn-sec-border: #254166;
            --btn-sec-text: #e2e8f0;
            --btn-sec-hover: #163257;
            --code-ghost: rgba(251, 173, 3, 0.06);
        }
        body {
            margin: 0;
            min-height: 100vh;
            font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: var(--bg-page);
            background-image:
                linear-gradient(to right, var(--bg-grid) 1px, transparent 1px),
                linear-gradient(to bottom, var(--bg-grid) 1px, transparent 1px);
            background-size: 32px 32px;
            color: var(--text-main);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
        }
        .card {
            width: 100%;
            max-width: 560px;
            background: var(--bg-card);
            border: 1px solid var(--border-card);
            border-radius: 18px;
            overflow: hidden;
            box-shadow: 0 22px 50px -16px rgba(7, 21, 38, 0.25);
        }
        .banner {
            background: linear-gradient(135deg, #071526 0%, #003e65 75%, #004e7e 100%);
            border-bottom: 4px solid #fbad03;
            padding: 22px 28px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .brand img {
            height: 36px;
            width: auto;
            display: block;
        }
        .brand-text {
            display: flex;
            flex-direction: column;
            line-height: 1.1;
        }
        .brand-name {
            color: #ffffff;
            font-weight: 800;
            font-size: 15px;
            letter-spacing: 0.08em;
        }
        .brand-sub {
            color: #fbad03;
            font-weight: 700;
            font-size: 9.5px;
            letter-spacing: 0.14em;
            margin-top: 2px;
        }
        .pill {
            display: inline-flex;
            align-items: center;
            padding: 5px 11px;
            border-radius: 999px;
            background: rgba(251, 173, 3, 0.16);
            border: 1px solid rgba(251, 173, 3, 0.45);
            color: #fcd34d;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            white-space: nowrap;
        }
        .content {
            position: relative;
            padding: 36px 32px 30px;
            text-align: center;
            overflow: hidden;
        }
        .ghost-code {
            position: absolute;
            top: 8px;
            left: 50%;
            transform: translateX(-50%);
            font-size: 132px;
            font-weight: 900;
            line-height: 1;
            color: var(--code-ghost);
            pointer-events: none;
            user-select: none;
            letter-spacing: -0.04em;
        }
        .icon-wrap {
            position: relative;
            z-index: 1;
            width: 64px;
            height: 64px;
            margin: 0 auto 18px;
            border-radius: 16px;
            background: linear-gradient(135deg, #003e65 0%, #071526 100%);
            border: 2px solid #fbad03;
            color: #fbad03;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 10px 24px -8px rgba(0, 62, 101, 0.45);
        }
        .status-code {
            position: relative;
            z-index: 1;
            display: inline-block;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.12em;
            color: #2684a8;
            text-transform: uppercase;
            margin-bottom: 6px;
        }
        h1 {
            position: relative;
            z-index: 1;
            margin: 0 0 10px;
            font-size: 24px;
            font-weight: 800;
            letter-spacing: -0.02em;
            color: var(--text-main);
        }
        .desc {
            position: relative;
            z-index: 1;
            margin: 0 auto 28px;
            max-width: 440px;
            font-size: 14.5px;
            line-height: 1.6;
            color: var(--text-muted);
        }
        .actions {
            position: relative;
            z-index: 1;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 12px;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 11px 22px;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 700;
            text-decoration: none;
            cursor: pointer;
            transition: transform 0.12s ease, background-color 0.15s ease, box-shadow 0.15s ease;
            border: 1px solid transparent;
        }
        .btn:active { transform: translateY(1px); }
        .btn-primary {
            background: #003e65;
            color: #ffffff;
            box-shadow: 0 8px 18px -6px rgba(0, 62, 101, 0.45);
        }
        .btn-primary:hover {
            background: #002d4a;
        }
        .btn-secondary {
            background: var(--btn-sec-bg);
            border-color: var(--btn-sec-border);
            color: var(--btn-sec-text);
        }
        .btn-secondary:hover {
            background: var(--btn-sec-hover);
        }
        .footer {
            padding: 14px 24px;
            border-top: 1px solid var(--border-card);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            font-size: 11.5px;
            color: var(--text-muted);
        }
        .footer strong {
            color: var(--text-main);
        }
        @media (max-width: 480px) {
            .banner { padding: 18px 20px; flex-direction: column; align-items: flex-start; }
            .content { padding: 28px 20px 24px; }
            .actions { flex-direction: column; width: 100%; }
            .btn { width: 100%; }
            .footer { flex-direction: column; text-align: center; }
        }
    </style>
</head>
<body>
    <main class="card" role="main">
        <header class="banner">
            <div class="brand">
                <img src="/bimetica_logo_blanco.png" alt="BIMETICA" onerror="this.style.display='none'">
                <div class="brand-text">
                    <span class="brand-name">BIMETICA</span>
                    <span class="brand-sub">DISEÑO Y CONSTRUCCIÓN</span>
                </div>
            </div>
            <span class="pill">{{ $badge }}</span>
        </header>

        <section class="content">
            <div class="ghost-code" aria-hidden="true">{{ $code }}</div>

            <div class="icon-wrap" aria-hidden="true">
                @yield('icon')
            </div>

            <div class="status-code">Error {{ $code }}</div>
            <h1>{{ $heading }}</h1>
            <p class="desc">{{ $message }}</p>

            <div class="actions">
                <a href="{{ $dashboardUrl }}" target="_top" class="btn btn-primary">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="3" width="7" height="9" rx="1"></rect>
                        <rect x="14" y="3" width="7" height="5" rx="1"></rect>
                        <rect x="14" y="12" width="7" height="9" rx="1"></rect>
                        <rect x="3" y="16" width="7" height="5" rx="1"></rect>
                    </svg>
                    <span>Ir al Dashboard</span>
                </a>

                <button type="button" class="btn btn-secondary" onclick="if (window.history.length > 1) { window.history.back(); } else { window.top.location.href = @json($dashboardUrl); }">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M19 12H5"></path>
                        <path d="m12 19-7-7 7-7"></path>
                    </svg>
                    <span>Volver atrás</span>
                </button>
            </div>
        </section>

        <footer class="footer">
            <span>Sistema Cotizador <strong>BIMETICA S.R.L.</strong></span>
            <span>Código HTTP {{ $code }}</span>
        </footer>
    </main>
</body>
</html>
