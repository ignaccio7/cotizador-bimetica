@php
    $data = $contractData ?? [];
    $selectedIds = array_map('intval', $selectedServiceIds ?? []);
    $additionalClients = is_array($data['additional_clients'] ?? null) ? array_values($data['additional_clients']) : [];
    $projectFocus = is_array($data['project_focus'] ?? null) ? $data['project_focus'] : [];

    $clientName = trim((string) ($data['client_name'] ?? ''));
    $clientCi = trim((string) ($data['client_ci'] ?? ''));
    $clientAddress = trim((string) ($data['client_address'] ?? ''));
    $clientEmail = trim((string) ($data['client_email'] ?? ''));
    $clientWhatsapp = trim((string) ($data['client_whatsapp'] ?? ''));
    $priceText = trim((string) ($data['price_text'] ?? ''));
    $areaText = trim((string) ($data['area_text'] ?? ''));
    $tariffText = trim((string) ($data['tariff_text'] ?? ''));

    $selectedServiceNames = [];
    foreach ($companyServices ?? [] as $srv) {
        if (in_array((int) data_get($srv, 'id'), $selectedIds, true)) {
            $selectedServiceNames[] = (string) data_get($srv, 'name', '');
        }
    }
    $selectedServicesText = match (count($selectedServiceNames)) {
        0 => '—',
        1 => $selectedServiceNames[0],
        default => implode(', ', array_slice($selectedServiceNames, 0, -1)) . ' Y ' . end($selectedServiceNames),
    };

    // Bloque honesto de precio y desglose (1 servicio vs 2+ servicios)
    if (count($selectedIds) > 1) {
        $priceDetailHtml = '<strong>' . e($priceText !== '' ? $priceText : '—') . '</strong>'
            . ', detallado de la siguiente manera: <strong>'
            . e($tariffText !== '' ? $tariffText : '—') . '</strong>';
    } else {
        $priceDetailHtml = '<strong>' . e($priceText !== '' ? $priceText : '—') . '</strong>';
        if ($areaText !== '') {
            $priceDetailHtml .= ', en función a <strong>' . e($areaText) . '</strong>';
        }
        if ($tariffText !== '') {
            $isBareTariff = (bool) preg_match('/^(\d|AF\b|Bs\.)/i', $tariffText);
            $tariffPrefix = $isBareTariff ? 'con un arancel de ' : 'con ';
            $priceDetailHtml .= ($areaText !== '' ? ' ' : ', ')
                . $tariffPrefix . '<strong>' . e($tariffText) . '</strong>';
        }
    }

    $focusHtml = '';
    foreach ($headerData['project_focus_options'] ?? [] as $option) {
        $checked = in_array($option, $projectFocus, true);
        $focusHtml .= '<span style="margin-left: 8px;">'
            . e($option)
            . ' <span class="check-font" style="display: inline-block; width: 11px; height: 11px; line-height: 11px; border: 1px solid #000000; text-align: center; font-size: 9pt; font-weight: bold; vertical-align: middle;">'
            . ($checked ? '&#10003;' : '&nbsp;')
            . '</span></span>';
    }

    $slots = [
        'cliente_nombre' => '<strong>' . e(mb_strtoupper($clientName !== '' ? $clientName : '—', 'UTF-8')) . '</strong>',
        'cliente_ci' => '<strong>' . e($clientCi !== '' ? $clientCi : '—') . '</strong>',
        'cliente_domicilio' => '<strong>' . e($clientAddress !== '' ? $clientAddress : '—') . '</strong>',
        'servicios_seleccionados' => '<strong style="text-transform: uppercase;">' . e($selectedServicesText) . '</strong>',
        'enfoque_proyecto' => $focusHtml,
        'detalle_precio_servicios' => $priceDetailHtml,
        'precio_total' => '<strong>' . e($priceText !== '' ? $priceText : '—') . '</strong>',
        'superficie' => '<strong>' . e($areaText !== '' ? $areaText : '—') . '</strong>',
        'arancel' => '<strong>' . e($tariffText !== '' ? $tariffText : '—') . '</strong>',
        'cliente_correo' => e($clientEmail !== '' ? $clientEmail : '—'),
        'cliente_whatsapp' => '<strong>' . e($clientWhatsapp !== '' ? $clientWhatsapp : '—') . '</strong>',
        'empresa_correo' => '<u>' . e((string) ($headerData['company_email'] ?? '')) . '</u>',
        'empresa_whatsapp' => e((string) ($headerData['company_whatsapp'] ?? '')),
        'ciudad' => e((string) ($headerData['signature_city'] ?? '')),
        'fecha_literal' => '<strong style="text-decoration: underline;">' . e((string) ($legalDate ?? '—')) . '</strong>',
    ];

    $replaceInline = static fn (string $text, array $customSlots): string => (string) preg_replace_callback(
        '/\{\{([a-z_]+)\}\}/',
        static fn (array $matches): string => $customSlots[$matches[1]] ?? $matches[0],
        e($text)
    );

    // Retrocompatibilidad para snapshots históricos que aún usen los 3 tokens juntos en 6.1
    $isLegacyPriceLine = ! preg_match('/\{\{detalle_precio_servicios\}\}/', $line)
        && preg_match('/\{\{precio_total\}\}/', $line)
        && preg_match('/\{\{superficie\}\}/', $line)
        && preg_match('/\{\{arancel\}\}/', $line);

    $clientTokenMatches = [];
    preg_match_all('/\{\{(cliente_nombre|cliente_ci|cliente_domicilio)\}\}/', $line, $clientTokenMatches, PREG_OFFSET_CAPTURE);
    $hasClientTokens = count($clientTokenMatches[0]) > 0;

    if ($isLegacyPriceLine) {
        preg_match('/^(\d+\.\d+\s+)/', $line, $m);
        $prefix = $m[1] ?? '';
        $serviceWord = count($selectedIds) > 1 ? 'de los servicios' : 'del servicio';
        $renderedHtml = e($prefix)
            . "El precio total por la prestación {$serviceWord} es de {$priceDetailHtml}, según la cotización aprobada por las PARTES.";
    } elseif ($hasClientTokens && count($additionalClients) > 0) {
        // Cortar automáticamente en PREFIJO + MOLDE REPETIBLE + SUFIJO usando el 1er y último {{cliente_*}}
        $firstTokenOffset = (int) $clientTokenMatches[0][0][1];
        $lastMatch = $clientTokenMatches[0][count($clientTokenMatches[0]) - 1];
        $lastTokenEnd = (int) $lastMatch[1] + strlen($lastMatch[0]);

        $beforeFirst = substr($line, 0, $firstTokenOffset);
        $moldStart = $firstTokenOffset;
        if (preg_match('/((?:El|el|La|la)\s+)?Sr\.?\s*\(a\)\.?:?\s*$/u', $beforeFirst, $titleMatch, PREG_OFFSET_CAPTURE)) {
            $moldStart = (int) $titleMatch[0][1];
        }

        $prefix = substr($line, 0, $moldStart);
        $mold = substr($line, $moldStart, $lastTokenEnd - $moldStart);
        $suffix = substr($line, $lastTokenEnd);

        $allPeople = array_merge(
            [['name' => $clientName, 'ci' => $clientCi, 'address' => $clientAddress]],
            array_map(static fn (array $extra): array => [
                'name' => trim((string) ($extra['name'] ?? '')),
                'ci' => trim((string) ($extra['ci'] ?? '')),
                'address' => trim((string) ($extra['address'] ?? '')),
            ], $additionalClients)
        );

        $renderedPeople = [];
        foreach ($allPeople as $person) {
            $personSlots = array_merge($slots, [
                'cliente_nombre' => '<strong>' . e(mb_strtoupper($person['name'] !== '' ? $person['name'] : '—', 'UTF-8')) . '</strong>',
                'cliente_ci' => '<strong>' . e($person['ci'] !== '' ? $person['ci'] : '—') . '</strong>',
                'cliente_domicilio' => '<strong>' . e($person['address'] !== '' ? $person['address'] : '—') . '</strong>',
            ]);
            $renderedPeople[] = $replaceInline($mold, $personSlots);
        }

        $hasCommas = str_contains($mold, ',');
        $midSep = $hasCommas ? '; ' : ', ';
        $lastSep = $hasCommas ? '; y ' : ' y ';
        $joinedPeople = count($renderedPeople) === 1
            ? $renderedPeople[0]
            : implode($midSep, array_slice($renderedPeople, 0, -1)) . $lastSep . end($renderedPeople);

        $renderedHtml = $replaceInline($prefix, $slots) . $joinedPeople . $replaceInline($suffix, $slots);
    } else {
        $renderedHtml = $replaceInline($line, $slots);
    }
@endphp
{!! $renderedHtml !!}
