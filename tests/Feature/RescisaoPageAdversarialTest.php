<?php

namespace Tests\Feature;

use Tests\TestCase;

class RescisaoPageAdversarialTest extends TestCase
{
    public function test_rescisao_com_barra_final_e_query_string(): void
    {
        $this->withoutVite();
        $this->get('/rescisao?x=<script>alert(1)</script>')
            ->assertOk()
            ->assertDontSee('<script>alert(1)</script>', false);
    }

    public function test_metodo_post_nao_e_aceito(): void
    {
        $this->post('/rescisao')->assertStatus(405);
    }

    public function test_pagina_inicial_mantem_canonical_e_description_originais(): void
    {
        $this->withoutVite();
        $this->get('/')
            ->assertOk()
            ->assertSee('<link rel="canonical" href="https://calculadora.onovoprogramador.com" />', false)
            ->assertSee('Calculadora de investimento e previdência para programadores', false);
    }

    public function test_rescisao_usa_meta_description_propria(): void
    {
        $this->withoutVite();
        $this->get('/rescisao')
            ->assertOk()
            ->assertSee('verbas rescisórias', false)
            ->assertDontSee('Planeje sua Previdência</title>', false);
    }
}
