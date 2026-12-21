<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateContractTemplateRequest;
use App\Models\ContractTemplate;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ContractTemplateController extends Controller
{
    /**
     * Display the editor for the single company contract template.
     */
    public function index(): Response
    {
        $template = ContractTemplate::active()->first()
            ?? ContractTemplate::orderBy('id', 'asc')->firstOrFail();

        $orderedClauses = collect($template->clauses ?? [])
            ->sortBy('order')
            ->values()
            ->all();

        return Inertia::render('contract-templates/index', [
            'template' => [
                'id' => $template->id,
                'name' => $template->name,
                'header_data' => $template->header_data ?? [],
                'clauses' => $orderedClauses,
            ],
            'placeholders' => $this->availablePlaceholders(),
        ]);
    }

    /**
     * Update the company contract template (only affects future contracts; existing snapshots remain intact).
     */
    public function update(
        UpdateContractTemplateRequest $request,
        ContractTemplate $contractTemplate
    ): RedirectResponse {
        $validated = $request->validated();

        $headerData = $validated['header_data'];
        $headerData['project_focus_options'] = array_values(
            array_map(fn (string $opt): string => trim($opt), $headerData['project_focus_options'])
        );

        $normalizedClauses = collect($validated['clauses'])
            ->sortBy('order')
            ->values()
            ->map(fn (array $clause, int $index): array => [
                'order' => $index + 1,
                'key' => trim((string) $clause['key']),
                'heading' => trim((string) $clause['heading']),
                'body' => trim((string) $clause['body']),
                'is_active' => (bool) $clause['is_active'],
            ])
            ->all();

        $contractTemplate->update([
            'name' => trim((string) $validated['name']),
            'header_data' => $headerData,
            'clauses' => $normalizedClauses,
        ]);

        return to_route('contract-templates.index')
            ->with('success', 'Plantilla de contrato actualizada correctamente. Los nuevos contratos usarán estos cambios.');
    }

    /**
     * Catalog of placeholders recognized by ContractSheet and the DomPDF template.
     *
     * @return list<array{token: string, label: string, kind: 'inline'|'block'}>
     */
    protected function availablePlaceholders(): array
    {
        return [
            ['token' => '{{cliente_nombre}}', 'label' => 'Nombre del cliente', 'kind' => 'inline'],
            ['token' => '{{cliente_ci}}', 'label' => 'C.I. del cliente', 'kind' => 'inline'],
            ['token' => '{{cliente_domicilio}}', 'label' => 'Domicilio personal (C.I.)', 'kind' => 'inline'],
            ['token' => '{{servicios_seleccionados}}', 'label' => 'Servicios contratados', 'kind' => 'inline'],
            ['token' => '{{enfoque_proyecto}}', 'label' => 'Enfoque del proyecto', 'kind' => 'inline'],
            ['token' => '{{detalle_precio_servicios}}', 'label' => 'Precio total y desglose por servicio', 'kind' => 'inline'],
            ['token' => '{{precio_total}}', 'label' => 'Precio total literal', 'kind' => 'inline'],
            ['token' => '{{superficie}}', 'label' => 'Base de cálculo (m²)', 'kind' => 'inline'],
            ['token' => '{{arancel}}', 'label' => 'Arancel / desglose', 'kind' => 'inline'],
            ['token' => '{{cliente_correo}}', 'label' => 'Correo del cliente', 'kind' => 'inline'],
            ['token' => '{{cliente_whatsapp}}', 'label' => 'WhatsApp del cliente', 'kind' => 'inline'],
            ['token' => '{{empresa_correo}}', 'label' => 'Correo de la empresa', 'kind' => 'inline'],
            ['token' => '{{empresa_whatsapp}}', 'label' => 'WhatsApp de la empresa', 'kind' => 'inline'],
            ['token' => '{{ciudad}}', 'label' => 'Ciudad de firma', 'kind' => 'inline'],
            ['token' => '{{fecha_literal}}', 'label' => 'Fecha literal', 'kind' => 'inline'],
            ['token' => '{{tabla_servicios}}', 'label' => 'Tabla de servicios (✓)', 'kind' => 'block'],
            ['token' => '{{firmas}}', 'label' => 'Bloque de firmas', 'kind' => 'block'],
        ];
    }
}
