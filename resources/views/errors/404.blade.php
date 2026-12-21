@extends('errors.layout')

@section('code', '404')
@section('title', 'Página no encontrada')
@section('badge', 'RECURSO NO ENCONTRADO')
@section('heading', 'No encontramos lo que buscas')
@section('message', 'La dirección que ingresaste no existe o el documento (cotización, cliente o contrato) fue eliminado o movido.')

@section('icon')
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="8"></circle>
        <path d="m21 21-4.3-4.3"></path>
        <path d="M11 8v3"></path>
        <path d="M11 14h.01"></path>
    </svg>
@endsection
