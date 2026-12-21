@php
    $data = $contractData ?? [];
    $selectedIds = array_map('intval', $selectedServiceIds ?? []);
    $additionalClients = is_array($data['additional_clients'] ?? null) ? $data['additional_clients'] : [];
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

    $isPriceClause = preg_match('/\{\{precio_total\}\}/', $line)
        && preg_match('/\{\{superficie\}\}/', $line)
        && preg_match('/\{\{arancel\}\}/', $line);

    $isMultiClientClause = count($additionalClients) > 0
        && preg_match('/\{\{cliente_nombre\}\}/', $line)
        && preg_match('/\{\{cliente_ci\}\}/', $line);

    $renderedHtml = '';

    if ($isPriceClause) {
        preg_match('/^(\d+\.\d+\s+)/', $line, $m);
        $prefix = $m[1] ?? '';

        if (count($selectedIds) > 1) {
            $renderedHtml = e($prefix)
                . 'El precio total por la prestación de los servicios es de <strong>'
                . e($priceText !== '' ? $priceText : '—')
                . '</strong>, detallado de la siguiente manera: <strong>'
                . e($tariffText !== '' ? $tariffText : '—')
                . '</strong>, según la cotización aprobada por las PARTES.';
        } else {
            $renderedHtml = e($prefix)
                . 'El precio total por la prestación del servicio es de <strong>'
                . e($priceText !== '' ? $priceText : '—')
                . '</strong>';

            if ($areaText !== '') {
                $renderedHtml .= ', en función a <strong>' . e($areaText) . '</strong>';
            }
            if ($tariffText !== '') {
                $renderedHtml .= ($areaText !== '' ? ' ' : ', ')
                    . 'con un arancel de <strong>' . e($tariffText) . '</strong>';
            }
            $renderedHtml .= ', según la cotización aprobada por las PARTES.';
        }
    } elseif ($isMultiClientClause) {
        preg_match('/^(\d+\.\d+\s+)/', $line, $m);
        $prefix = $m[1] ?? '';

        $renderedHtml = e($prefix)
            . 'El Sr. (a): <strong>' . e(mb_strtoupper($clientName !== '' ? $clientName : '—', 'UTF-8')) . '</strong>'
            . ', mayor de edad, hábil por derecho, titular de la Cédula de Identidad <strong>' . e($clientCi !== '' ? $clientCi : '—') . '</strong>'
            . ', con domicilio <strong>' . e($clientAddress !== '' ? $clientAddress : '—') . '</strong>';

        $extraCount = count($additionalClients);
        foreach (array_values($additionalClients) as $idx => $extra) {
            $eName = trim((string) ($extra['name'] ?? ''));
            $eCi = trim((string) ($extra['ci'] ?? ''));
            $eAddr = trim((string) ($extra['address'] ?? ''));
            $connector = ($idx === $extraCount - 1) ? '; y el Sr. (a): ' : '; el Sr. (a): ';

            $renderedHtml .= $connector . '<strong>' . e(mb_strtoupper($eName !== '' ? $eName : '—', 'UTF-8')) . '</strong>'
                . ', mayor de edad, hábil por derecho, titular de la Cédula de Identidad <strong>' . e($eCi !== '' ? $eCi : '—') . '</strong>'
                . ', con domicilio <strong>' . e($eAddr !== '' ? $eAddr : '—') . '</strong>';
        }

        $renderedHtml .= '; quienes en adelante y para efectos del presente contrato se denominarán el <strong>CLIENTE</strong>.';
    } else {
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

        $renderedHtml = (string) preg_replace_callback(
            '/\{\{([a-z_]+)\}\}/',
            fn (array $matches): string => $slots[$matches[1]] ?? $matches[0],
            e($line)
        );
    }
@endphp
{!! $renderedHtml !!}
