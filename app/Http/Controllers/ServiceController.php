<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreServiceRequest;
use App\Http\Requests\UpdateServiceRequest;
use App\Models\Parameter;
use App\Models\Service;
use App\Models\Setting;
use App\Models\Variable;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    /**
     * Display a listing of services with their formulas and available variables.
     */
    public function index(): Response
    {
        $services = Service::with([
            'formulas' => function ($query) {
                $query->with('variables:id,name,type,value_type,default_value,options')
                    ->orderBy('is_subtotal', 'asc')
                    ->orderBy('id', 'asc');
            },
        ])
            ->orderBy('created_at', 'desc')
            ->get(['id', 'name', 'category', 'description', 'created_at']);

        // Mapear fórmulas para que el frontend reciba directamente sus variables asociadas
        $services->each(function ($service) {
            $service->formulas->transform(function ($formula) {
                return [
                    'id' => $formula->id,
                    'service_id' => $formula->service_id,
                    'name' => $formula->name,
                    'code' => $formula->code,
                    'expression' => $formula->expression,
                    'is_visible' => (bool) $formula->is_visible,
                    'is_subtotal' => (bool) $formula->is_subtotal,
                    'variable_names' => $formula->variables->pluck('name')->values()->all(),
                    'variables' => $formula->variables->map(function ($v) {
                        return [
                            'id' => $v->id,
                            'name' => $v->name,
                            'type' => $v->type,
                            'value_type' => $v->value_type,
                            'default_value' => $v->default_value,
                            'options' => $v->options,
                        ];
                    })->values()->all(),
                ];
            });
        });

        $availableVariables = Variable::orderBy('name', 'asc')->pluck('name')->values()->all();

        $infoGroup = Setting::get('quote_service_info_parameter_group', '');

        $parameters = Parameter::active()
            ->forServices()
            ->where('type', '!=', 'formula')
            ->when($infoGroup !== '', fn ($q) => $q->where('group', '!=', $infoGroup))
            ->orderBy('group', 'asc')
            ->orderBy('name', 'asc')
            ->get(['id', 'group', 'group_label', 'scope', 'name', 'type', 'value', 'description']);

        return Inertia::render('services/index', [
            'services' => $services,
            'availableVariables' => $availableVariables,
            'parameters' => $parameters,
        ]);
    }

    /**
     * Store a newly created service in storage.
     */
    public function store(StoreServiceRequest $request): RedirectResponse
    {
        Service::create($request->validated());

        return redirect()->route('services.index')
            ->with('success', 'Servicio creado correctamente.');
    }

    /**
     * Update the specified service in storage.
     */
    public function update(UpdateServiceRequest $request, Service $service): RedirectResponse
    {
        $service->update($request->validated());

        return redirect()->route('services.index')
            ->with('success', 'Servicio actualizado correctamente.');
    }

    /**
     * Remove the specified service from storage.
     */
    public function destroy(Service $service): RedirectResponse
    {
        $usages = [];

        if ($service->quoteServices()->exists()) {
            $usages[] = 'cotizaciones';
        }
        if ($service->initialFormServices()->exists()) {
            $usages[] = 'formularios iniciales';
        }
        if ($service->designationServices()->exists()) {
            $usages[] = 'hojas de designación';
        }
        if ($service->contractServices()->exists()) {
            $usages[] = 'contratos';
        }

        if ($usages !== []) {
            return redirect()->route('services.index')
                ->with(
                    'error',
                    "No se puede eliminar el servicio '{$service->name}' porque ya está registrado en: "
                    . implode(', ', $usages)
                    . '.'
                );
        }

        $service->delete();

        return redirect()->route('services.index')
            ->with('success', 'Servicio eliminado correctamente.');
    }
}
