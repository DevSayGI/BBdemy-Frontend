import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PerfilService } from '../service/perfil.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './perfil.component.html',
  styleUrls: ['./perfil.component.css']
})

export class PerfilComponent implements OnInit {
  perfilForm!: FormGroup; // FormGroup que representa o formulário do perfil
  carregando = signal(false);
  mensagem = signal<string | null>(null);

  constructor(private fb: FormBuilder, private perfilService: PerfilService) {}

  ngOnInit(): void {
    // Inicializa o formulário com os campos nome, email (desabilitado) e pontos
    this.perfilForm = this.fb.group({
      nome: [''],
      email: [{ value: '', disabled: true }], // email não editável
      pontos: [{ value: '', disabled: true }] // pontos não editáveis
    });

    // Carrega os dados do perfil ao iniciar o componente
    this.carregarPerfil();
  }

  carregarPerfil(): void {
    this.carregando.set(true); // Sinaliza que o carregamento começou
    this.mensagem.set(null);

    this.perfilService
      .getPerfil()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (perfil) => this.perfilForm.patchValue(perfil),
        error: () => this.mensagem.set('Erro ao carregar perfil'),
      });
  }

  salvar(): void {
    this.carregando.set(true);
    this.mensagem.set(null);

    this.perfilService
      .atualizarPerfil(this.perfilForm.getRawValue())
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: () => this.mensagem.set('Perfil atualizado com sucesso!'),
        error: () => this.mensagem.set('Erro ao atualizar perfil'),
      });
  }
}