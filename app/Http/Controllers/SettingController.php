<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateQuoteFooterRequest;
use App\Http\Requests\UpdateSettingRequest;
use App\Models\Parameter;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    /**
     * Display a listing of system settings.
     */
    public function index(): Response
    {
        $totalFormulaSetting = Setting::where('key', 'quote_total_formula')->first();
        $clientParameterSetting = Setting::where('key', 'quote_client_parameter_group')->first();
        $serviceInfoParameterSetting = Setting::where('key', 'quote_service_info_parameter_group')->first();
        $projectTypeParameterSetting = Setting::where('key', 'quote_project_type_parameter_group')->first();

        $availableParameters = Parameter::active()
            ->whereIn('scope', ['total', 'global', 'service'])
            ->orderBy('scope', 'asc')
            ->orderBy('group', 'asc')
            ->get(['id', 'group', 'group_label', 'scope', 'name', 'type', 'value']);

        return Inertia::render('configurations/index', [
            'totalFormulaSetting' => $totalFormulaSetting,
            'clientParameterSetting' => $clientParameterSetting,
            'serviceInfoParameterSetting' => $serviceInfoParameterSetting,
            'projectTypeParameterSetting' => $projectTypeParameterSetting,
            'availableParameters' => $availableParameters,
            'quoteFooter' => Setting::getQuoteFooterConfig(),
        ]);
    }

    /**
     * Update the specified setting in storage.
     */
    public function update(UpdateSettingRequest $request, string $key): RedirectResponse
    {
        Setting::set($key, $request->input('value') ?? '', null, null);

        return redirect()->back()
            ->with('success', 'Configuración actualizada correctamente.');
    }

    /**
     * Update bank accounts, private Base64 QR image and commercial signature settings.
     */
    public function updateQuoteFooter(UpdateQuoteFooterRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $current = Setting::getQuoteFooterConfig();

        $accounts = array_values(array_map(fn ($row) => [
            'bank' => trim((string) ($row['bank'] ?? '')),
            'number' => trim((string) ($row['number'] ?? '')),
        ], $validated['bank_accounts'] ?? []));

        Setting::set(
            'quote_bank_accounts',
            json_encode([
                'holder' => trim((string) $validated['bank_holder']),
                'accounts' => $accounts,
            ], JSON_UNESCAPED_UNICODE),
            'Cuentas Bancarias Habilitadas',
            'json'
        );

        $imageBase64 = $current['qr_image_base64'];
        if ($request->boolean('remove_qr_image')) {
            $imageBase64 = null;
        }
        if ($request->hasFile('qr_image')) {
            $file = $request->file('qr_image');
            $mime = $file->getMimeType() ?: 'image/png';
            $imageBase64 = 'data:'.$mime.';base64,'.base64_encode($file->get());
        }

        Setting::set(
            'quote_payment_qr',
            json_encode([
                'title' => trim((string) $validated['qr_title']),
                'subtitle' => trim((string) ($validated['qr_subtitle'] ?? '')),
                'image_base64' => $imageBase64,
            ], JSON_UNESCAPED_UNICODE),
            'Pago QR / Transferencia',
            'json'
        );

        Setting::set(
            'quote_advisor_signature',
            json_encode([
                'title' => trim((string) $validated['signature_title']),
                'phone' => trim((string) ($validated['signature_phone'] ?? '')),
            ], JSON_UNESCAPED_UNICODE),
            'Firma de Asesor Comercial',
            'json'
        );

        return redirect()->back()
            ->with('success', 'Pie de cotización (cuentas, QR y firma) actualizado correctamente.');
    }
}
