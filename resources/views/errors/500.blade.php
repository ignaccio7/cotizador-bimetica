@extends('errors.layout')

@section('code', '500')
@section('title', 'Error del servidor')
@section('badge', 'ERROR INTERNO')
@section('heading', 'Ocurrió un problema inesperado')
@section('message', 'No pudimos completar tu solicitud debido a un error interno del sistema. Regresa al Dashboard e intenta nuevamente.')

@section('icon')
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
        <path d="M12 9v4"></path>
        <path d="M12 17h.01"></path>
    </svg>
@endsection
