@php
    $additionalClients = is_array($contractData['additional_clients'] ?? null)
        ? $contractData['additional_clients']
        : [];
    $clientCount = 1 + count($additionalClients);
    $isMultiClient = $clientCount > 1;

    $signers = [
        [
            'type' => 'company',
            'name' => (string) ($headerData['signer_name'] ?? ''),
            'ci' => (string) ($headerData['signer_ci'] ?? ''),
            'company' => (string) ($headerData['signer_company'] ?? ''),
            'role' => (string) ($headerData['signer_role'] ?? 'LA EMPRESA'),
        ],
    ];

    for ($i = 1; $i <= $clientCount; $i++) {
        $signers[] = [
            'type' => 'client',
            'label' => $isMultiClient ? "CLIENTE {$i}" : 'CLIENTE',
        ];
    }

    $signerRows = array_chunk($signers, 2);
@endphp

@foreach ($signerRows as $row)
    <table style="width: 100%; border-collapse: collapse; margin-top: 56px; page-break-inside: avoid;">
        <tr>
            @foreach ($row as $signer)
                <td style="width: 50%; vertical-align: top; text-align: center; padding: 0 12px; font-size: 9pt; line-height: 1.35;">
                    <div style="border-bottom: 1px solid #000000; width: 210px; margin: 0 auto 6px auto;">&nbsp;</div>

                    @if ($signer['type'] === 'company')
                        <div style="font-weight: bold;">{{ $signer['name'] }}</div>
                        <div>{{ $signer['ci'] }}</div>
                        <div>{{ $signer['company'] }}</div>
                        <div style="font-weight: bold; margin-top: 2px;">{{ $signer['role'] }}</div>
                    @else
                        <div style="text-align: left; width: 210px; margin: 0 auto 2px auto;">NOMBRE: __________________________</div>
                        <div style="text-align: left; width: 210px; margin: 0 auto 2px auto;">C.I.: _______________________________</div>
                        <div style="font-weight: bold; margin-top: 3px;">{{ $signer['label'] }}</div>
                    @endif
                </td>
            @endforeach

            @if (count($row) === 1)
                <td style="width: 50%;"></td>
            @endif
        </tr>
    </table>
@endforeach
