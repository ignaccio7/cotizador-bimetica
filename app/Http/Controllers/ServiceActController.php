<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreServiceActRequest;
use App\Models\Contract;
use App\Models\ContractService;
use App\Models\Quote;
use App\Models\ServiceAct;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ServiceActController extends Controller
{
    private const SPANISH_MONTHS = [
        1 => 'enero',
        2 => 'febrero',
        3 => 'marzo',
        4 => 'abril',
        5 => 'mayo',
        6 => 'junio',
        7 => 'julio',
        8 => 'agosto',
        9 => 'septiembre',
        10 => 'octubre',
        11 => 'noviembre',
        12 => 'diciembre',
    ];

    /**
     * Show the editable sheet for a service Delivery or Withdrawal Act (creates defaults if not yet saved).
     */
    public function show(
        Quote $quote,
        Contract $contract,
        ContractService $contractService,
        string $type,
        Request $request
    ): Response {
        $this->authorizeAndValidateScope($quote, $contract, $contractService, $type, $request);

        $contractService->load([
            'service:id,name,description',
            'designationService.initialFormService:id,service_id,service_code',
        ]);
        $quote->load([
            'client:id,code,full_name,ci,phone',
            'clients:id,code,full_name,ci,phone',
            'quoteServices:id,quote_id,service_id,quote_floor_group_id,filled_variables',
            'floorGroups:id,quote_id,table_name,total_area',
        ]);

        $existingAct = ServiceAct::where('contract_service_id', $contractService->id)
            ->where('type', $type)
            ->first();

        $defaultData = match ($type) {
            ServiceAct::TYPE_DELIVERY => $this->buildDeliveryDefaults($quote, $contract, $contractService),
            ServiceAct::TYPE_NOTIFICATION => $this->buildNotificationDefaults($quote, $contract, $contractService),
            default => $this->buildWithdrawalDefaults($quote, $contract, $contractService),
        };

        $component = match ($type) {
            ServiceAct::TYPE_DELIVERY => 'service-acts/delivery',
            ServiceAct::TYPE_NOTIFICATION => 'service-acts/notification',
            default => 'service-acts/withdrawal',
        };

        return Inertia::render($component, [
            'quote' => [
                'id' => $quote->id,
                'code' => $quote->code,
                'status' => $quote->status,
            ],
            'contract' => [
                'id' => $contract->id,
                'contract_number' => $contract->contract_number,
                'form_date' => $contract->form_date?->format('Y-m-d'),
            ],
            'contractService' => [
                'id' => $contractService->id,
                'service_id' => $contractService->service_id,
                'service_name' => $contractService->service?->name ?? 'Servicio',
                'service_code' => $contractService->designationService?->initialFormService?->service_code,
            ],
            'act' => $existingAct ? [
                'id' => $existingAct->id,
                'type' => $existingAct->type,
                'act_date' => $existingAct->act_date?->format('Y-m-d'),
                'act_data' => $existingAct->act_data,
            ] : null,
            'defaultActDate' => now()->format('Y-m-d'),
            'defaultActData' => $defaultData,
            'clientSignersCount' => $this->countContractSigners($quote, $contract),
        ]);
    }

    /**
     * Create or update the Delivery or Withdrawal Act for a contracted service.
     */
    public function save(
        StoreServiceActRequest $request,
        Quote $quote,
        Contract $contract,
        ContractService $contractService,
        string $type
    ): RedirectResponse {
        $this->authorizeAndValidateScope($quote, $contract, $contractService, $type, $request);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede guardar el acta porque la cotización está anulada.');
        }

        $validated = $request->validated();

        ServiceAct::updateOrCreate(
            [
                'contract_service_id' => $contractService->id,
                'type' => $type,
            ],
            [
                'act_date' => $validated['act_date'],
                'act_data' => $validated['act_data'],
                'created_by' => $request->user()?->id,
            ]
        );

        $label = match ($type) {
            ServiceAct::TYPE_DELIVERY => 'Acta de Entrega',
            ServiceAct::TYPE_NOTIFICATION => 'Notificación de Resolución de Contrato',
            default => 'Acta de Desistimiento',
        };

        return back()->with('success', "{$label} guardada correctamente.");
    }

    /**
     * Ensure user access and strict ownership chain: Quote -> Contract -> ContractService + valid type.
     */
    protected function authorizeAndValidateScope(
        Quote $quote,
        Contract $contract,
        ContractService $contractService,
        string $type,
        Request $request
    ): void {
        $user = $request->user();
        abort_if(
            ! $user || (! $user->isAdmin() && $quote->seller_id !== $user->id),
            403,
            'No tienes permiso para acceder a las actas de esta cotización.'
        );

        abort_unless(
            in_array($type, [
                ServiceAct::TYPE_DELIVERY,
                ServiceAct::TYPE_NOTIFICATION,
                ServiceAct::TYPE_WITHDRAWAL,
            ], true),
            404
        );

        $contractQuoteId = (int) ($contract->designation?->initialForm?->quote_id ?? 0);
        abort_if(
            $contractQuoteId !== (int) $quote->id || (int) $contractService->contract_id !== (int) $contract->id,
            404
        );
    }

    /**
     * Build prefilled editable defaults for an Acta de Entrega from Contract + Service + Quote.
     *
     * @return array<string, mixed>
     */
    protected function buildDeliveryDefaults(
        Quote $quote,
        Contract $contract,
        ContractService $contractService
    ): array {
        $header = is_array($contract->template_snapshot['header_data'] ?? null)
            ? $contract->template_snapshot['header_data']
            : [];

        $clientNames = $this->resolveContractClientNames($quote, $contract);
        $serviceName = mb_strtoupper((string) ($contractService->service?->name ?? ''), 'UTF-8');
        $whatsapp = trim((string) ($header['company_whatsapp'] ?? '71212168'));

        return [
            'contract_number' => (string) $contract->contract_number,
            'contract_date_text' => $this->formatSpanishDate($contract->form_date),
            'service_name' => $serviceName,
            'client_treatment' => count($clientNames) > 1 ? 'a los señores' : 'al señor(a)',
            'client_name' => mb_strtoupper(implode(' y ', $clientNames), 'UTF-8'),
            'dimensions_text' => $this->resolveServiceDimensionsText($quote, $contractService),
            'deliverables_text' => trim((string) ($contractService->service?->description ?? '')),
            'city' => (string) ($header['signature_city'] ?? 'La Paz'),
            'signer_name' => (string) ($header['signer_name'] ?? 'JOEL EDUARDO FRANCO RIVAS DELGADO'),
            'signer_ci' => (string) ($header['signer_ci'] ?? '12376082'),
            'signer_company' => (string) ($header['signer_company'] ?? 'DISEÑO Y CONSTRUCCIÓN BIMETICA SRL.'),
            'footer_text' => "Av. 16 de Julio (el prado), Edificio San Pablo #1479, piso 5, Of. 506 - La Paz. Celular: {$whatsapp}",
        ];
    }

    /**
     * Build prefilled editable defaults for a Notificación de Resolución de Contrato.
     *
     * @return array<string, mixed>
     */
    protected function buildNotificationDefaults(
        Quote $quote,
        Contract $contract,
        ContractService $contractService
    ): array {
        $header = is_array($contract->template_snapshot['header_data'] ?? null)
            ? $contract->template_snapshot['header_data']
            : [];

        $clientNames = $this->resolveContractClientNames($quote, $contract);
        $serviceNameRaw = trim((string) ($contractService->service?->name ?? 'Servicio'));
        $serviceNameLower = mb_strtolower($serviceNameRaw, 'UTF-8');
        $serviceNameUpper = mb_strtoupper($serviceNameRaw, 'UTF-8');

        return [
            'city' => (string) ($header['signature_city'] ?? 'La Paz'),
            'client_treatment' => count($clientNames) > 1 ? 'Señores Clientes' : 'Señor Cliente',
            'client_name' => implode(' y ', $clientNames),
            'contract_number' => (string) $contract->contract_number,
            'contract_date_text' => $this->formatSpanishDate($contract->form_date, true),
            'service_name' => $serviceNameLower,
            'followup_detail' => '',
            'company_name' => 'DISEÑO Y CONSTRUCCIÓN BIMETICA SRL.',
            'deadline_text' => '3 días hábiles',
            'office_address' => 'Central, Av. 16 de Julio Nro. 1479, Edificio San Pablo – Piso 5 – Oficina Nro. 506',
            'presentation_stage' => "PRIMERA PRESENTACIÓN DE PROYECTO {$serviceNameUpper}",
            'signer_name' => (string) ($header['signer_name'] ?? 'JOEL EDUARDO FRANCO RIVAS DELGADO'),
            'signer_ci' => (string) ($header['signer_ci'] ?? '12376082'),
            'signer_company' => (string) ($header['signer_company'] ?? 'DISEÑO Y CONSTRUCCIÓN BIMETICA S.R.L.'),
        ];
    }

    /**
     * Build prefilled editable defaults for an Acta Interna de Desistimiento from Contract + Service.
     *
     * @return array<string, mixed>
     */
    protected function buildWithdrawalDefaults(
        Quote $quote,
        Contract $contract,
        ContractService $contractService
    ): array {
        $serviceName = (string) ($contractService->service?->name ?? 'Servicio');
        $fileNumber = (string) ($contractService->designationService?->initialFormService?->service_code ?: $contract->contract_number);
        $clientNames = $this->resolveContractClientNames($quote, $contract);
        $contractDateShort = $contract->form_date ? $contract->form_date->format('d/m/Y') : now()->format('d/m/Y');

        return [
            'file_number' => $fileNumber,
            'company_name' => 'DISEÑO Y CONSTRUCCIÓN BIMÉTICA S.R.L.',
            'client_name' => mb_strtoupper(implode(' y ', $clientNames), 'UTF-8'),
            'contract_number' => (string) $contract->contract_number,
            'contract_reference' => "Contrato Privado N° {$contract->contract_number} de Prestación de Servicios de {$serviceName}",
            'subscription_date_text' => $this->formatSpanishDate($contract->form_date),
            'office_address' => 'Av. 16 de Julio Nro. 1479, Edificio San Pablo – Piso 5 – Oficina Nro. 506, La Paz',
            'chronology' => [
                [
                    'label' => $contractDateShort,
                    'text' => "Suscripción del Contrato Privado N° {$contract->contract_number} para la elaboración de {$serviceName}.",
                ],
                [
                    'label' => 'Vencimiento de Plazo',
                    'text' => 'Habiendo transcurrido el plazo otorgado sin recepción de apersonamiento ni rectificación por parte del cliente.',
                ],
            ],
            'legal_clause_text' => 'Cláusula Decimosexta, numeral 17.2.2: Resolución a requerimiento de la EMPRESA por causas atribuibles al CLIENTE. inc. a) Por abandono o desistimiento unilateral del servicio(s), sea de forma expresa o tácita, por el lapso de cuarenta y ocho (48) horas, en cualquier etapa.',
            'liberation_stage' => mb_strtoupper($serviceName, 'UTF-8'),
        ];
    }

    /**
     * Extract client names from contract_data (fallback to quote clients).
     *
     * @return list<string>
     */
    protected function resolveContractClientNames(Quote $quote, Contract $contract): array
    {
        $data = is_array($contract->contract_data) ? $contract->contract_data : [];
        $names = [];

        $primary = trim((string) ($data['client_name'] ?? ''));
        if ($primary !== '') {
            $names[] = $primary;
        }

        foreach ((array) ($data['additional_clients'] ?? []) as $extra) {
            $extraName = is_array($extra) ? trim((string) ($extra['name'] ?? '')) : '';
            if ($extraName !== '') {
                $names[] = $extraName;
            }
        }

        if ($names === []) {
            foreach ($quote->clients as $c) {
                if (trim($c->full_name) !== '') {
                    $names[] = trim($c->full_name);
                }
            }
        }

        if ($names === [] && $quote->client) {
            $names[] = $quote->client->full_name;
        }

        return $names;
    }

    /**
     * Count how many client signature lines to render on the Delivery Act.
     */
    protected function countContractSigners(Quote $quote, Contract $contract): int
    {
        return max(1, count($this->resolveContractClientNames($quote, $contract)));
    }

    /**
     * Resolve a clean initial dimensions string (e.g. "418.14 M2") for a single contracted service.
     */
    protected function resolveServiceDimensionsText(Quote $quote, ContractService $contractService): string
    {
        $qs = $quote->quoteServices->firstWhere('service_id', $contractService->service_id);
        if (! $qs) {
            return '';
        }

        if ($qs->quote_floor_group_id) {
            $group = $quote->floorGroups->firstWhere('id', $qs->quote_floor_group_id);
            if ($group && (float) $group->total_area > 0) {
                return number_format((float) $group->total_area, 2, '.', '').' M2';
            }
        }

        $vars = is_array($qs->filled_variables) ? $qs->filled_variables : [];
        foreach (['area', 'superficie', 'm2', 'metros_cuadrados'] as $key) {
            if (isset($vars[$key]) && is_numeric($vars[$key]) && (float) $vars[$key] > 0) {
                return number_format((float) $vars[$key], 2, '.', '').' M2';
            }
        }

        return '';
    }

    /**
     * Format a Carbon date as "27 de octubre de 2026" (or "27 de Octubre de 2026" when capitalized).
     */
    protected function formatSpanishDate(?CarbonInterface $date, bool $capitalizeMonth = false): string
    {
        if (! $date) {
            return '';
        }

        $month = self::SPANISH_MONTHS[(int) $date->month] ?? '';
        if ($capitalizeMonth && $month !== '') {
            $month = mb_strtoupper(mb_substr($month, 0, 1, 'UTF-8'), 'UTF-8').mb_substr($month, 1, null, 'UTF-8');
        }

        return "{$date->day} de {$month} de {$date->year}";
    }
}
