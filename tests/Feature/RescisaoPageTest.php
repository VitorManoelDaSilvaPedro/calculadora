<?php

namespace Tests\Feature;

use Tests\TestCase;

class RescisaoPageTest extends TestCase
{
    public function test_a_pagina_de_rescisao_e_renderizada(): void
    {
        $this->withoutVite();

        $this->get('/rescisao')
            ->assertOk()
            ->assertSee('id="root"', false)
            ->assertSee('<title>Calculadora de Rescisão CLT', false)
            ->assertSee('https://calculadora.onovoprogramador.com/rescisao', false);
    }

    public function test_a_pagina_inicial_mantem_o_titulo_original(): void
    {
        $this->withoutVite();

        $this->get('/')
            ->assertOk()
            ->assertSee('<title>Calculadora de Investimento para Programadores', false);
    }
}
