@extends('errors.layout')

@section('code', '429')
@section('title', 'Demasiadas solicitudes')
@section('badge', 'LÍMITE TEMPORAL')
@section('heading', 'Demasiados intentos seguidos')
@section('message', 'Realizaste demasiadas solicitudes en poco tiempo. Espera unos segundos antes de volver a intentarlo.')

@section('icon')
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m12 14 4-4"></path>
        <path d="M3.34 19a10 10 0 1 1 17.32 0"></path>
    </svg>
@endsection
