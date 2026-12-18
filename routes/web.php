<?php

use Illuminate\Support\Facades\Route;

Route::view('/', 'app');

Route::view('/rescisao', 'app', [
    'title' => 'Calculadora de Rescisão CLT | ONP - Calcule suas verbas rescisórias',
    'description' => 'Calcule a rescisão do contrato de trabalho CLT: saldo de salário, aviso prévio proporcional, 13º, férias com 1/3 e multa do FGTS para dispensa sem justa causa, pedido de demissão, justa causa e acordo.',
    'canonical' => 'https://calculadora.onovoprogramador.com/rescisao',
]);
