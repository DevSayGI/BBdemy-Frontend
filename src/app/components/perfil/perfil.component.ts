import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PerfilService } from '../service/perfil.service';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './perfil.component.html',
  styleUrls: ['./perfil.component.css']
})

export class PerfilComponent implements OnInit {
  perfilForm!: FormGroup; // FormGroup que representa o formulário do perfil
  carregando = false; // Flag para indicar estado de carregamento
  mensagem: string | null = null; // Mensagem de feedback para o usuário

  constructor(private fb: FormBuilder, private perfilService: PerfilService) {}

  ngOnInit(): void {
    // Inicializa o formulário com os campos nome, email (desabilitado) e pontos
    this.perfilForm = this.fb.group({
      nome: [''],
      email: [{ value: '', disabled: true }], // email não editável
      pontos: ['']
    });

    // Carrega os dados do perfil ao iniciar o componente
    this.carregarPerfil();
  }

  carregarPerfil(): void {
    this.carregando = true; // Sinaliza que o carregamento começou
    this.perfilService.getPerfil().subscribe({
      next: (perfil : any) => {
        this.perfilForm.patchValue(perfil); // Atualiza o formulário com os dados recebidos
        this.carregando = false; // Finaliza o estado de carregamento
      },
      error: () => {
        this.mensagem = 'Erro ao carregar perfil'; // Mensagem de erro
        this.carregando = false; // Finaliza o estado de carregamento
      }
    });
  }

  salvar(): void {
    this.carregando = true; // Sinaliza que o salvamento começou
    // Envia os dados do formulário (incluindo campos desabilitados) para atualização
    this.perfilService.atualizarPerfil(this.perfilForm.getRawValue()).subscribe({
      next: () => {
        this.mensagem = 'Perfil atualizado com sucesso!'; // Mensagem de sucesso
        this.carregando = false; // Finaliza o estado de carregamento
      },
      error: () => {
        this.mensagem = 'Erro ao atualizar perfil'; // Mensagem de erro
        this.carregando = false; // Finaliza o estado de carregamento
      }
    });
  }
}