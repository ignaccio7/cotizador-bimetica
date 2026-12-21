@extends('errors.layout')

@section('code', '419')
@section('title', 'Sesión expirada')
@section('badge', 'SESIÓN CADUCADA')
@section('heading', 'Tu sesión ha expirado')
@section('message', 'Por seguridad, el formulario permaneció inactivo demasiado tiempo. Vuelve al Dashboard o recarga la página e intenta nuevamente.')

@section('icon')
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
@endsection
