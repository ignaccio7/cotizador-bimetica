<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Contrato {{ $contractNumber }}</title>
    <style>
        @page {
            size: letter portrait;
            margin: 2.2cm 2.2cm 2.5cm 2.2cm;
        }

        body {
            font-family: "DejaVu Serif", Georgia, serif;
            font-size: 10pt;
            line-height: 1.38;
            color: #000000;
            margin: 0;
            padding: 0;
        }

        .doc-title {
            text-align: center;
            font-size: 11.5pt;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.4px;
            margin: 0;
        }

        .doc-number {
            text-align: right;
            font-size: 10pt;
            font-weight: bold;
            margin: 4px 0 12px 0;
        }

        .clause {
            margin-bottom: 10px;
        }

        .clause-heading {
            font-weight: bold;
            margin: 0 0 4px 0;
            page-break-after: avoid;
        }

        .clause-p {
            text-align: justify;
            margin: 0 0 5px 0;
        }

        .check-font {
            font-family: "DejaVu Sans", sans-serif;
        }
    </style>
</head>
<body>
    <h1 class="doc-title">{{ $headerData['title'] ?? 'CONTRATO PRIVADO DE PRESTACIÓN DE SERVICIOS' }}</h1>
    <div class="doc-number">N° DE CONTRATO {{ $contractNumber ?: '—' }}</div>

    @if (! empty($headerData['intro_paragraph']))
        <p class="clause-p" style="margin-bottom: 12px;">{{ $headerData['intro_paragraph'] }}</p>
    @endif

    @php
        $servicesTableToken = '{'.'{tabla_servicios}'.'}';
        $signaturesToken = '{'.'{firmas}'.'}';
    @endphp

    @foreach ($orderedClauses as $clause)
        @php
            $lines = array_values(array_filter(
                array_map('trim', explode("\n", (string) ($clause['body'] ?? ''))),
                fn (string $l): bool => $l !== ''
            ));
        @endphp

        <div class="clause">
            @if (count($lines) === 1)
                <p class="clause-p">
                    <strong>{{ $clause['heading'] ?? '' }}</strong> @include('pdf.partials.contract-clause-line', ['line' => $lines[0]])
                </p>
            @else
                <p class="clause-heading">{{ $clause['heading'] ?? '' }}</p>
                @foreach ($lines as $line)
                    @if ($line === $servicesTableToken)
                        @includeIf('pdf.partials.contract-services-table')
                    @elseif ($line === $signaturesToken)
                        @includeIf('pdf.partials.contract-signatures')
                    @else
                        <p class="clause-p">@include('pdf.partials.contract-clause-line', ['line' => $line])</p>
                    @endif
                @endforeach
            @endif
        </div>
    @endforeach
</body>
</html>
