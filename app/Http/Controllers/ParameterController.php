<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreParameterRequest;
use App\Http\Requests\UpdateParameterRequest;
use App\Models\Formula;
use App\Models\Parameter;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ParameterController extends Controller
{
    /**
     * Display a listing of parameters.
     */
    public function index(): Response
    {
        $parameters = Parameter::orderBy('group')
            ->orderBy('created_at')
            ->orderBy('id')
            ->get();

        $groupUsage = $this->buildGroupUsageMap(
            $parameters->pluck('group')->unique()->values()->all()
        );

        return Inertia::render('parameters/index', [
            'parameters' => $parameters,
            'groupUsage' => $groupUsage,
        ]);
    }

    /**
     * Store a newly created parameter in storage.
     */
    public function store(StoreParameterRequest $request): RedirectResponse
    {
        Parameter::create($request->validated());

        return redirect()->route('parameters.index')
            ->with('success', 'Parámetro creado correctamente.');
    }

    /**
     * Update the specified parameter in storage.
     */
    public function update(UpdateParameterRequest $request, Parameter $parameter): RedirectResponse
    {
        $wasActive = $parameter->is_active;
        $parameter->update($request->validated());

        $redirect = redirect()->route('parameters.index')
            ->with('success', 'Parámetro actualizado correctamente.');

        if (!$wasActive || $parameter->is_active) {
            return $redirect;
        }

        $stillHasActive = Parameter::where('group', $parameter->group)
            ->where('is_active', true)
            ->exists();

        if (!$stillHasActive) {
            $groupLabel = $parameter->group_label ?: $parameter->group;
            if ($warning = $this->buildInactiveGroupWarning($parameter->group, $groupLabel)) {
                $redirect->with('warning', $warning);
            }
        }

        return $redirect;
    }

    /**
     * Toggle active status for all parameters belonging to a group.
     */
    public function toggleGroup(string $group): RedirectResponse
    {
        $exists = Parameter::where('group', $group)->exists();
        if (!$exists) {
            return redirect()->route('parameters.index')
                ->with('error', "No se encontró el grupo '{$group}'.");
        }

        $hasActive = Parameter::where('group', $group)
            ->where('is_active', true)
            ->exists();
        $newStatus = !$hasActive;

        Parameter::where('group', $group)->update(['is_active' => $newStatus]);

        $groupLabel = Parameter::where('group', $group)->value('group_label') ?: $group;
        $redirect = redirect()->route('parameters.index');

        if ($newStatus) {
            return $redirect->with('success', "Grupo '{$groupLabel}' activado correctamente.");
        }

        $redirect->with('success', "Grupo '{$groupLabel}' inactivado correctamente.");

        if ($warning = $this->buildInactiveGroupWarning($group, $groupLabel)) {
            $redirect->with('warning', $warning);
        }

        return $redirect;
    }

    /**
     * Remove the specified parameter from storage.
     */
    public function destroy(Parameter $parameter): RedirectResponse
    {
        $groupCount = Parameter::where('group', $parameter->group)->count();

        if ($groupCount <= 1) {
            $usages = $this->findGroupUsage($parameter->group);

            if ($usages !== []) {
                return redirect()->route('parameters.index')
                    ->with(
                        'error',
                        "No puedes eliminar el último parámetro de '{$parameter->group}' porque sigue en uso en: "
                        . implode(', ', $usages)
                        . '. Inactiva el grupo o quita primero esa referencia.'
                    );
            }
        }

        $parameter->delete();

        return redirect()->route('parameters.index')
            ->with('success', 'Parámetro eliminado correctamente.');
    }

    /**
     * Build a warning message when a group has no active parameters left but is still referenced.
     */
    private function buildInactiveGroupWarning(string $group, string $groupLabel): ?string
    {
        $usages = $this->findGroupUsage($group);
        if ($usages === []) {
            return null;
        }

        return "El grupo '{$groupLabel}' ({$group}) quedó sin elementos activos, pero sigue referenciado en: "
            . implode(', ', $usages)
            . '. Actualiza esas fórmulas o configuraciones para evitar errores de cálculo.';
    }

    /**
     * Return all formula and setting references for a single parameter group.
     *
     * @return list<string>
     */
    private function findGroupUsage(string $group): array
    {
        return $this->buildGroupUsageMap([$group])[$group] ?? [];
    }

    /**
     * Scan service formulas and system settings once to map where each group is referenced.
     *
     * @param  array<int, string>  $groups
     * @return array<string, list<string>>
     */
    private function buildGroupUsageMap(array $groups): array
    {
        $usageMap = [];
        foreach ($groups as $group) {
            $usageMap[$group] = [];
        }

        if ($usageMap === []) {
            return $usageMap;
        }

        $formulas = Formula::with('service:id,name')
            ->get(['id', 'service_id', 'name', 'expression']);

        $settings = Setting::whereIn('key', [
            'quote_total_formula',
            'quote_client_parameter_group',
            'quote_service_info_parameter_group',
        ])->pluck('value', 'key');

        $totalFormulaExpr = (string) ($settings['quote_total_formula'] ?? '');
        $clientParamGroup = (string) ($settings['quote_client_parameter_group'] ?? '');
        $serviceInfoParamGroup = (string) ($settings['quote_service_info_parameter_group'] ?? '');

        foreach (array_keys($usageMap) as $group) {
            $pattern = '/\b' . preg_quote($group, '/') . '\b/i';

            foreach ($formulas as $formula) {
                if (preg_match($pattern, (string) $formula->expression)) {
                    $serviceName = $formula->service?->name ?? 'Servicio';
                    $usageMap[$group][] = "Fórmula '{$formula->name}' ({$serviceName})";
                }
            }

            if ($totalFormulaExpr !== '' && preg_match($pattern, $totalFormulaExpr)) {
                $usageMap[$group][] = 'Configuración: Fórmula del Total de Cotización';
            }

            if ($clientParamGroup === $group) {
                $usageMap[$group][] = 'Configuración: Parámetro Obligatorio en Ficha del Cliente';
            }

            if ($serviceInfoParamGroup === $group) {
                $usageMap[$group][] = 'Configuración: Columna Informativa al Final de Servicios';
            }
        }

        return $usageMap;
    }
}
