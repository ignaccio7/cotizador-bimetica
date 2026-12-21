@php
    $selectedIds = array_map('intval', $selectedServiceIds ?? []);
@endphp

<table style="width: 100%; border-collapse: collapse; margin: 8px 0 10px 0; font-size: 9pt; line-height: 1.3;">
    <tbody>
        @foreach ($companyServices as $idx => $srv)
            @php
                $srvId = (int) data_get($srv, 'id');
                $srvName = (string) data_get($srv, 'name', '');
                $srvDesc = (string) data_get($srv, 'description', '');
                $isChecked = in_array($srvId, $selectedIds, true);
            @endphp
            <tr style="page-break-inside: avoid;">
                <td style="border: 1px solid #000000; padding: 5px 7px; vertical-align: top;">
                    <div style="font-weight: bold;">{{ $idx + 1 }}. {{ $srvName }}</div>
                    @if ($srvDesc !== '')
                        <div style="font-size: 8.5pt; margin-top: 2px;">{{ $srvDesc }}</div>
                    @endif
                </td>
                <td style="border: 1px solid #000000; width: 44px; text-align: center; vertical-align: middle;">
                    <span class="check-font" style="display: inline-block; width: 15px; height: 15px; line-height: 15px; border: 1px solid #000000; text-align: center; font-size: 11pt; font-weight: bold;">
                        {!! $isChecked ? '&#10003;' : '&nbsp;' !!}
                    </span>
                </td>
            </tr>
        @endforeach
    </tbody>
</table>
