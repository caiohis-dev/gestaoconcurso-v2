export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      bancos: {
        Row: {
          apelido: string
          codigo_compe: string
          nome: string
        }
        Insert: {
          apelido: string
          codigo_compe: string
          nome: string
        }
        Update: {
          apelido?: string
          codigo_compe?: string
          nome?: string
        }
        Relationships: []
      }
      candidatos: {
        Row: {
          bairro: string | null
          cargo: string | null
          cargo_id: string | null
          celular: string | null
          cep: string | null
          cidade: string | null
          complemento: string | null
          concurso_id_origem: string | null
          confirmado: boolean
          cpf: string | null
          created_at: string | null
          created_by: string | null
          data_nascimento: string | null
          edital_id: string
          email: string | null
          hora_nascimento: string | null
          id: string
          identidade_emissao: string | null
          identidade_numero: string | null
          identidade_orgao: string | null
          identidade_uf: string | null
          logradouro: string | null
          n_inscricao: string
          nome: string
          numero: string | null
          portador_deficiencia: boolean
          raca: string | null
          sala_especial: string | null
          sexo: string | null
          telefone: string | null
          uf: string | null
          updated_at: string | null
        }
        Insert: {
          bairro?: string | null
          cargo?: string | null
          cargo_id?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          concurso_id_origem?: string | null
          confirmado?: boolean
          cpf?: string | null
          created_at?: string | null
          created_by?: string | null
          data_nascimento?: string | null
          edital_id: string
          email?: string | null
          hora_nascimento?: string | null
          id?: string
          identidade_emissao?: string | null
          identidade_numero?: string | null
          identidade_orgao?: string | null
          identidade_uf?: string | null
          logradouro?: string | null
          n_inscricao: string
          nome: string
          numero?: string | null
          portador_deficiencia?: boolean
          raca?: string | null
          sala_especial?: string | null
          sexo?: string | null
          telefone?: string | null
          uf?: string | null
          updated_at?: string | null
        }
        Update: {
          bairro?: string | null
          cargo?: string | null
          cargo_id?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          concurso_id_origem?: string | null
          confirmado?: boolean
          cpf?: string | null
          created_at?: string | null
          created_by?: string | null
          data_nascimento?: string | null
          edital_id?: string
          email?: string | null
          hora_nascimento?: string | null
          id?: string
          identidade_emissao?: string | null
          identidade_numero?: string | null
          identidade_orgao?: string | null
          identidade_uf?: string | null
          logradouro?: string | null
          n_inscricao?: string
          nome?: string
          numero?: string | null
          portador_deficiencia?: boolean
          raca?: string | null
          sala_especial?: string | null
          sexo?: string | null
          telefone?: string | null
          uf?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidatos_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidatos_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      candidatos_alocacao: {
        Row: {
          candidato_id: string
          created_at: string
          created_by: string | null
          id: string
          origem: string
          prova_id: string
          sala_id: string
        }
        Insert: {
          candidato_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          origem: string
          prova_id: string
          sala_id: string
        }
        Update: {
          candidato_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          origem?: string
          prova_id?: string
          sala_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidatos_alocacao_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidatos_alocacao_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidatos_alocacao_sala_prova_fkey"
            columns: ["sala_id", "prova_id"]
            isOneToOne: false
            referencedRelation: "salas_prova_distribuidas"
            referencedColumns: ["id", "prova_id"]
          },
        ]
      }
      candidatos_fora_do_automatico: {
        Row: {
          candidato_id: string
          created_at: string
          created_by: string | null
          prova_id: string
        }
        Insert: {
          candidato_id: string
          created_at?: string
          created_by?: string | null
          prova_id: string
        }
        Update: {
          candidato_id?: string
          created_at?: string
          created_by?: string | null
          prova_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidatos_fora_do_automatico_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidatos_fora_do_automatico_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
        ]
      }
      candidatos_importacao: {
        Row: {
          created_at: string
          created_by: string | null
          edital_id: string
          id: number
          importacao_id: string
          linha: Json
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          edital_id: string
          id?: never
          importacao_id: string
          linha: Json
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edital_id?: string
          id?: never
          importacao_id?: string
          linha?: Json
        }
        Relationships: [
          {
            foreignKeyName: "candidatos_importacao_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      candidatos_relatorio_importacao: {
        Row: {
          campo: string
          created_at: string
          detalhe: string
          edital_id: string
          id: string
          n_inscricao: string
          situacao: string
        }
        Insert: {
          campo: string
          created_at?: string
          detalhe: string
          edital_id: string
          id?: string
          n_inscricao: string
          situacao: string
        }
        Update: {
          campo?: string
          created_at?: string
          detalhe?: string
          edital_id?: string
          id?: string
          n_inscricao?: string
          situacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidatos_relatorio_importacao_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      cargo_apelidos: {
        Row: {
          cargo_id: string
          created_at: string | null
          created_by: string | null
          id: string
          texto_chave: string | null
          texto_origem: string
        }
        Insert: {
          cargo_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          texto_chave?: string | null
          texto_origem: string
        }
        Update: {
          cargo_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          texto_chave?: string | null
          texto_origem?: string
        }
        Relationships: [
          {
            foreignKeyName: "cargo_apelidos_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
        ]
      }
      cargo_atribuicoes: {
        Row: {
          cargo_id: string
          created_at: string
          created_by: string | null
          id: string
          ordem: number
          texto: string
          updated_at: string
        }
        Insert: {
          cargo_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          ordem: number
          texto: string
          updated_at?: string
        }
        Update: {
          cargo_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          ordem?: number
          texto?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cargo_atribuicoes_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
        ]
      }
      cargos: {
        Row: {
          ativo: boolean
          carga_horaria_medida: string | null
          carga_horaria_periodo: string | null
          carga_horaria_valor: number | null
          codigo: string | null
          conselho_classe_obrigatorio: string | null
          conselho_classe_sigla: string | null
          created_at: string | null
          created_by: string | null
          descricao_sumaria: string | null
          escolaridade_minima: string | null
          grupo: string | null
          id: string
          nome: string
          nome_chave: string | null
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean
          carga_horaria_medida?: string | null
          carga_horaria_periodo?: string | null
          carga_horaria_valor?: number | null
          codigo?: string | null
          conselho_classe_obrigatorio?: string | null
          conselho_classe_sigla?: string | null
          created_at?: string | null
          created_by?: string | null
          descricao_sumaria?: string | null
          escolaridade_minima?: string | null
          grupo?: string | null
          id?: string
          nome: string
          nome_chave?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean
          carga_horaria_medida?: string | null
          carga_horaria_periodo?: string | null
          carga_horaria_valor?: number | null
          codigo?: string | null
          conselho_classe_obrigatorio?: string | null
          conselho_classe_sigla?: string | null
          created_at?: string | null
          created_by?: string | null
          descricao_sumaria?: string | null
          escolaridade_minima?: string | null
          grupo?: string | null
          id?: string
          nome?: string
          nome_chave?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cargos_conselho_classe_sigla_fkey"
            columns: ["conselho_classe_sigla"]
            isOneToOne: false
            referencedRelation: "conselhos_classe"
            referencedColumns: ["sigla"]
          },
        ]
      }
      colaboradores: {
        Row: {
          agencia: string | null
          agencia_dv: string | null
          codigo_banco: string | null
          colab_bairro: string | null
          colab_cep: string | null
          colab_chave_pix: string | null
          colab_cidade: string | null
          colab_complemento_endereco: string | null
          colab_cpf: string
          colab_data_nascimento: string
          colab_deficiente: boolean
          colab_email: string | null
          colab_estado_civil: number | null
          colab_grau_instrucao: number | null
          colab_matricula: string | null
          colab_nacionalidade: string | null
          colab_nome_completo: string
          colab_numero_casa: number | null
          colab_pis: string | null
          colab_raca: number | null
          colab_rua: string | null
          colab_senha: string | null
          colab_telefone: number | null
          colab_ultimo_acesso: string | null
          conta: string | null
          conta_dv: string | null
          created_at: string | null
          created_by: string | null
          id: string
          tipo_chave_pix: string | null
          tipo_conta: string | null
          updated_at: string | null
          user_id: string | null
          colab_nome_busca: string | null
        }
        Insert: {
          agencia?: string | null
          agencia_dv?: string | null
          codigo_banco?: string | null
          colab_bairro?: string | null
          colab_cep?: string | null
          colab_chave_pix?: string | null
          colab_cidade?: string | null
          colab_complemento_endereco?: string | null
          colab_cpf: string
          colab_data_nascimento: string
          colab_deficiente?: boolean
          colab_email?: string | null
          colab_estado_civil?: number | null
          colab_grau_instrucao?: number | null
          colab_matricula?: string | null
          colab_nacionalidade?: string | null
          colab_nome_completo: string
          colab_numero_casa?: number | null
          colab_pis?: string | null
          colab_raca?: number | null
          colab_rua?: string | null
          colab_senha?: string | null
          colab_telefone?: number | null
          colab_ultimo_acesso?: string | null
          conta?: string | null
          conta_dv?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          tipo_chave_pix?: string | null
          tipo_conta?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          agencia?: string | null
          agencia_dv?: string | null
          codigo_banco?: string | null
          colab_bairro?: string | null
          colab_cep?: string | null
          colab_chave_pix?: string | null
          colab_cidade?: string | null
          colab_complemento_endereco?: string | null
          colab_cpf?: string
          colab_data_nascimento?: string
          colab_deficiente?: boolean
          colab_email?: string | null
          colab_estado_civil?: number | null
          colab_grau_instrucao?: number | null
          colab_matricula?: string | null
          colab_nacionalidade?: string | null
          colab_nome_completo?: string
          colab_numero_casa?: number | null
          colab_pis?: string | null
          colab_raca?: number | null
          colab_rua?: string | null
          colab_senha?: string | null
          colab_telefone?: number | null
          colab_ultimo_acesso?: string | null
          conta?: string | null
          conta_dv?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          tipo_chave_pix?: string | null
          tipo_conta?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_colaboradores_banco"
            columns: ["codigo_banco"]
            isOneToOne: false
            referencedRelation: "bancos"
            referencedColumns: ["codigo_compe"]
          },
        ]
      }
      colaboradores_prova: {
        Row: {
          colaborador_id: string
          created_at: string | null
          created_by: string | null
          funcao_id: string | null
          id: string
          prova_unidade_id: string
          valor_pagamento: number | null
        }
        Insert: {
          colaborador_id: string
          created_at?: string | null
          created_by?: string | null
          funcao_id?: string | null
          id?: string
          prova_unidade_id: string
          valor_pagamento?: number | null
        }
        Update: {
          colaborador_id?: string
          created_at?: string | null
          created_by?: string | null
          funcao_id?: string | null
          id?: string
          prova_unidade_id?: string
          valor_pagamento?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "colaboradores_prova_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_prova_funcao_id_fkey"
            columns: ["funcao_id"]
            isOneToOne: false
            referencedRelation: "funcoes_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_prova_prova_unidade_id_fkey"
            columns: ["prova_unidade_id"]
            isOneToOne: false
            referencedRelation: "prova_unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      conselhos_classe: {
        Row: {
          created_at: string
          created_by: string | null
          email: string | null
          endereco: string | null
          nome: string
          observacao: string | null
          regional: string | null
          sigla: string
          site: string | null
          telefone: string | null
          unidade: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          endereco?: string | null
          nome: string
          observacao?: string | null
          regional?: string | null
          sigla: string
          site?: string | null
          telefone?: string | null
          unidade?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          endereco?: string | null
          nome?: string
          observacao?: string | null
          regional?: string | null
          sigla?: string
          site?: string | null
          telefone?: string | null
          unidade?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      conteudo_programatico: {
        Row: {
          aplica_a_todos_os_cargos: boolean
          area_id: string
          cargo_id: string | null
          created_at: string
          edital_id: string
          id: string
          texto_ementa: string
          updated_at: string
        }
        Insert: {
          aplica_a_todos_os_cargos?: boolean
          area_id: string
          cargo_id?: string | null
          created_at?: string
          edital_id: string
          id?: string
          texto_ementa: string
          updated_at?: string
        }
        Update: {
          aplica_a_todos_os_cargos?: boolean
          area_id?: string
          cargo_id?: string | null
          created_at?: string
          edital_id?: string
          id?: string
          texto_ementa?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_programatico_area_fkey"
            columns: ["area_id", "edital_id"]
            isOneToOne: false
            referencedRelation: "edital_areas_prova"
            referencedColumns: ["id", "edital_id"]
          },
          {
            foreignKeyName: "conteudo_programatico_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_programatico_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      coordenadores_prova: {
        Row: {
          colaborador_prova_id: string
          created_at: string | null
          created_by: string | null
          id: string
          prova_id: string
          user_id: string
        }
        Insert: {
          colaborador_prova_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          prova_id: string
          user_id: string
        }
        Update: {
          colaborador_prova_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          prova_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coordenadores_prova_colaborador_prova_id_fkey"
            columns: ["colaborador_prova_id"]
            isOneToOne: true
            referencedRelation: "colaboradores_prova"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coordenadores_prova_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
        ]
      }
      criterios_desempate: {
        Row: {
          aplica_a_todos_os_cargos: boolean
          area_id: string | null
          cargo_id: string | null
          created_at: string
          criterio_tipo: string
          edital_id: string
          id: string
          lista: string
          observacao: string | null
          ordem_prioridade: number
          updated_at: string
        }
        Insert: {
          aplica_a_todos_os_cargos?: boolean
          area_id?: string | null
          cargo_id?: string | null
          created_at?: string
          criterio_tipo: string
          edital_id: string
          id?: string
          lista: string
          observacao?: string | null
          ordem_prioridade: number
          updated_at?: string
        }
        Update: {
          aplica_a_todos_os_cargos?: boolean
          area_id?: string | null
          cargo_id?: string | null
          created_at?: string
          criterio_tipo?: string
          edital_id?: string
          id?: string
          lista?: string
          observacao?: string | null
          ordem_prioridade?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "criterios_desempate_area_fkey"
            columns: ["area_id", "edital_id"]
            isOneToOne: false
            referencedRelation: "edital_areas_prova"
            referencedColumns: ["id", "edital_id"]
          },
          {
            foreignKeyName: "criterios_desempate_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "criterios_desempate_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      cronograma_etapas: {
        Row: {
          chave: string | null
          created_at: string
          created_by: string | null
          datas: string[]
          edital_id: string
          exibir_data: boolean
          horario_limite: string | null
          id: string
          nome_evento: string
          observacao: string | null
          ordem: number
          permite_prorrogacao: boolean | null
          tipo: string
          updated_at: string
        }
        Insert: {
          chave?: string | null
          created_at?: string
          created_by?: string | null
          datas?: string[]
          edital_id: string
          exibir_data?: boolean
          horario_limite?: string | null
          id?: string
          nome_evento: string
          observacao?: string | null
          ordem?: number
          permite_prorrogacao?: boolean | null
          tipo?: string
          updated_at?: string
        }
        Update: {
          chave?: string | null
          created_at?: string
          created_by?: string | null
          datas?: string[]
          edital_id?: string
          exibir_data?: boolean
          horario_limite?: string | null
          id?: string
          nome_evento?: string
          observacao?: string | null
          ordem?: number
          permite_prorrogacao?: boolean | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cronograma_etapas_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_investidura: {
        Row: {
          aplica_a_todos_os_cargos: boolean
          cargo_id: string | null
          conselho_exigido: string | null
          created_at: string
          edital_id: string
          id: string
          nome_documento: string
          obrigatorio: boolean
          observacao: string | null
          ordem: number
          updated_at: string
        }
        Insert: {
          aplica_a_todos_os_cargos?: boolean
          cargo_id?: string | null
          conselho_exigido?: string | null
          created_at?: string
          edital_id: string
          id?: string
          nome_documento: string
          obrigatorio?: boolean
          observacao?: string | null
          ordem?: number
          updated_at?: string
        }
        Update: {
          aplica_a_todos_os_cargos?: boolean
          cargo_id?: string | null
          conselho_exigido?: string | null
          created_at?: string
          edital_id?: string
          id?: string
          nome_documento?: string
          obrigatorio?: boolean
          observacao?: string | null
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_investidura_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_investidura_conselho_exigido_fkey"
            columns: ["conselho_exigido"]
            isOneToOne: false
            referencedRelation: "conselhos_classe"
            referencedColumns: ["sigla"]
          },
          {
            foreignKeyName: "documentos_investidura_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      editais: {
        Row: {
          ano: number | null
          cabecalho_linha1: string | null
          cabecalho_linha2: string | null
          created_at: string | null
          created_by: string | null
          data_publicacao: string | null
          decreto_autorizador: string | null
          eh_modelo: boolean
          email_impugnacao: string | null
          entidade_executora: string | null
          executora_endereco: string | null
          id: string
          local_atendimento_candidato: string | null
          modelo_aplicado_em: string | null
          modelo_versao: string | null
          n_candidatos: number | null
          natureza_juridica: string | null
          nome: string
          numero_edital: string | null
          orgao_demandante: string | null
          orgao_oficial_publicacao: string | null
          prazo_validade_anos: number | null
          prorrogavel: boolean | null
          regime_trabalho: string | null
          secretaria_publicadora: string | null
          secretaria_sigla: string | null
          signatario_cargo: string | null
          signatario_nome: string | null
          site_oficial: string | null
          updated_at: string | null
        }
        Insert: {
          ano?: number | null
          cabecalho_linha1?: string | null
          cabecalho_linha2?: string | null
          created_at?: string | null
          created_by?: string | null
          data_publicacao?: string | null
          decreto_autorizador?: string | null
          eh_modelo?: boolean
          email_impugnacao?: string | null
          entidade_executora?: string | null
          executora_endereco?: string | null
          id?: string
          local_atendimento_candidato?: string | null
          modelo_aplicado_em?: string | null
          modelo_versao?: string | null
          n_candidatos?: number | null
          natureza_juridica?: string | null
          nome: string
          numero_edital?: string | null
          orgao_demandante?: string | null
          orgao_oficial_publicacao?: string | null
          prazo_validade_anos?: number | null
          prorrogavel?: boolean | null
          regime_trabalho?: string | null
          secretaria_publicadora?: string | null
          secretaria_sigla?: string | null
          signatario_cargo?: string | null
          signatario_nome?: string | null
          site_oficial?: string | null
          updated_at?: string | null
        }
        Update: {
          ano?: number | null
          cabecalho_linha1?: string | null
          cabecalho_linha2?: string | null
          created_at?: string | null
          created_by?: string | null
          data_publicacao?: string | null
          decreto_autorizador?: string | null
          eh_modelo?: boolean
          email_impugnacao?: string | null
          entidade_executora?: string | null
          executora_endereco?: string | null
          id?: string
          local_atendimento_candidato?: string | null
          modelo_aplicado_em?: string | null
          modelo_versao?: string | null
          n_candidatos?: number | null
          natureza_juridica?: string | null
          nome?: string
          numero_edital?: string | null
          orgao_demandante?: string | null
          orgao_oficial_publicacao?: string | null
          prazo_validade_anos?: number | null
          prorrogavel?: boolean | null
          regime_trabalho?: string | null
          secretaria_publicadora?: string | null
          secretaria_sigla?: string | null
          signatario_cargo?: string | null
          signatario_nome?: string | null
          site_oficial?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      edital_areas_prova: {
        Row: {
          created_at: string
          created_by: string | null
          edital_id: string
          id: string
          nome: string
          ordem: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          edital_id: string
          id?: string
          nome: string
          ordem: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edital_id?: string
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_areas_prova_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_canais_atendimento: {
        Row: {
          created_at: string
          edital_id: string
          endereco: string | null
          horario_funcionamento: string | null
          id: string
          observacao: string | null
          ordem: number
          rotulo: string
          tipo_canal: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          edital_id: string
          endereco?: string | null
          horario_funcionamento?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          rotulo: string
          tipo_canal: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          edital_id?: string
          endereco?: string | null
          horario_funcionamento?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          rotulo?: string
          tipo_canal?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_canais_atendimento_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_capitulos: {
        Row: {
          chave: string
          created_at: string
          created_by: string | null
          edital_id: string
          id: string
          incluido: boolean
          ordem: number
          updated_at: string
        }
        Insert: {
          chave: string
          created_at?: string
          created_by?: string | null
          edital_id: string
          id?: string
          incluido: boolean
          ordem: number
          updated_at?: string
        }
        Update: {
          chave?: string
          created_at?: string
          created_by?: string | null
          edital_id?: string
          id?: string
          incluido?: boolean
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_capitulos_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_cargo_atribuicoes: {
        Row: {
          created_at: string
          created_by: string | null
          edital_cargo_id: string
          id: string
          ordem: number
          texto: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          edital_cargo_id: string
          id?: string
          ordem: number
          texto: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edital_cargo_id?: string
          id?: string
          ordem?: number
          texto?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_cargo_atribuicoes_edital_cargo_id_fkey"
            columns: ["edital_cargo_id"]
            isOneToOne: false
            referencedRelation: "edital_cargos"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_cargo_unidades: {
        Row: {
          codigo_inscricao: string | null
          created_at: string
          edital_cargo_id: string
          id: string
          ordem: number
          unidade_lotacao_id: string
          updated_at: string
          vagas_ampla_concorrencia: number
          vagas_negros: number
          vagas_pcd: number
        }
        Insert: {
          codigo_inscricao?: string | null
          created_at?: string
          edital_cargo_id: string
          id?: string
          ordem?: number
          unidade_lotacao_id: string
          updated_at?: string
          vagas_ampla_concorrencia?: number
          vagas_negros?: number
          vagas_pcd?: number
        }
        Update: {
          codigo_inscricao?: string | null
          created_at?: string
          edital_cargo_id?: string
          id?: string
          ordem?: number
          unidade_lotacao_id?: string
          updated_at?: string
          vagas_ampla_concorrencia?: number
          vagas_negros?: number
          vagas_pcd?: number
        }
        Relationships: [
          {
            foreignKeyName: "edital_cargo_unidades_edital_cargo_id_fkey"
            columns: ["edital_cargo_id"]
            isOneToOne: false
            referencedRelation: "edital_cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edital_cargo_unidades_unidade_lotacao_id_fkey"
            columns: ["unidade_lotacao_id"]
            isOneToOne: false
            referencedRelation: "unidades_lotacao"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_cargos: {
        Row: {
          cadastro_reserva: boolean | null
          carga_horaria_unidade: string | null
          carga_horaria_valor: number | null
          cargo_conselho_classe_obrigatorio: string | null
          cargo_conselho_classe_sigla: string | null
          cargo_escolaridade_minima: string | null
          cargo_id: string
          cargo_nome: string
          codigo_inscricao: string | null
          created_at: string
          created_by: string | null
          descricao_sumaria: string | null
          edital_id: string
          habilitacao: string | null
          id: string
          regime_plantao_permitido: boolean | null
          taxa_inscricao: number | null
          updated_at: string
          vagas_ampla_concorrencia: number | null
          vagas_negros: number | null
          vagas_pcd: number | null
          vagas_total: number | null
          vencimento_base: number | null
        }
        Insert: {
          cadastro_reserva?: boolean | null
          carga_horaria_unidade?: string | null
          carga_horaria_valor?: number | null
          cargo_conselho_classe_obrigatorio?: string | null
          cargo_conselho_classe_sigla?: string | null
          cargo_escolaridade_minima?: string | null
          cargo_id: string
          cargo_nome?: string
          codigo_inscricao?: string | null
          created_at?: string
          created_by?: string | null
          descricao_sumaria?: string | null
          edital_id: string
          habilitacao?: string | null
          id?: string
          regime_plantao_permitido?: boolean | null
          taxa_inscricao?: number | null
          updated_at?: string
          vagas_ampla_concorrencia?: number | null
          vagas_negros?: number | null
          vagas_pcd?: number | null
          vagas_total?: number | null
          vencimento_base?: number | null
        }
        Update: {
          cadastro_reserva?: boolean | null
          carga_horaria_unidade?: string | null
          carga_horaria_valor?: number | null
          cargo_conselho_classe_obrigatorio?: string | null
          cargo_conselho_classe_sigla?: string | null
          cargo_escolaridade_minima?: string | null
          cargo_id?: string
          cargo_nome?: string
          codigo_inscricao?: string | null
          created_at?: string
          created_by?: string | null
          descricao_sumaria?: string | null
          edital_id?: string
          habilitacao?: string | null
          id?: string
          regime_plantao_permitido?: boolean | null
          taxa_inscricao?: number | null
          updated_at?: string
          vagas_ampla_concorrencia?: number | null
          vagas_negros?: number | null
          vagas_pcd?: number | null
          vagas_total?: number | null
          vencimento_base?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "edital_cargos_cargo_conselho_classe_sigla_fkey"
            columns: ["cargo_conselho_classe_sigla"]
            isOneToOne: false
            referencedRelation: "conselhos_classe"
            referencedColumns: ["sigla"]
          },
          {
            foreignKeyName: "edital_cargos_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edital_cargos_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_itens: {
        Row: {
          ancora: string | null
          capitulo_chave: string
          created_at: string
          created_by: string | null
          depende_da_regra: string | null
          depende_do_capitulo: string | null
          edital_id: string
          gerado_de: string | null
          id: string
          nivel: number
          ordem: number
          quadro_fonte: string | null
          texto: string | null
          tipo: string
          updated_at: string
        }
        Insert: {
          ancora?: string | null
          capitulo_chave: string
          created_at?: string
          created_by?: string | null
          depende_da_regra?: string | null
          depende_do_capitulo?: string | null
          edital_id: string
          gerado_de?: string | null
          id?: string
          nivel?: number
          ordem: number
          quadro_fonte?: string | null
          texto?: string | null
          tipo?: string
          updated_at?: string
        }
        Update: {
          ancora?: string | null
          capitulo_chave?: string
          created_at?: string
          created_by?: string | null
          depende_da_regra?: string | null
          depende_do_capitulo?: string | null
          edital_id?: string
          gerado_de?: string | null
          id?: string
          nivel?: number
          ordem?: number
          quadro_fonte?: string | null
          texto?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_itens_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_prova_areas: {
        Row: {
          area_id: string
          created_at: string
          created_by: string | null
          edital_id: string
          id: string
          prova_id: string
          quantidade_questoes: number | null
          updated_at: string
        }
        Insert: {
          area_id: string
          created_at?: string
          created_by?: string | null
          edital_id: string
          id?: string
          prova_id: string
          quantidade_questoes?: number | null
          updated_at?: string
        }
        Update: {
          area_id?: string
          created_at?: string
          created_by?: string | null
          edital_id?: string
          id?: string
          prova_id?: string
          quantidade_questoes?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_prova_areas_area_fkey"
            columns: ["area_id", "edital_id"]
            isOneToOne: false
            referencedRelation: "edital_areas_prova"
            referencedColumns: ["id", "edital_id"]
          },
          {
            foreignKeyName: "edital_prova_areas_prova_fkey"
            columns: ["prova_id", "edital_id"]
            isOneToOne: false
            referencedRelation: "edital_provas"
            referencedColumns: ["id", "edital_id"]
          },
        ]
      }
      edital_prova_cargos: {
        Row: {
          created_at: string
          created_by: string | null
          edital_cargo_id: string
          edital_id: string
          id: string
          prova_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          edital_cargo_id: string
          edital_id: string
          id?: string
          prova_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edital_cargo_id?: string
          edital_id?: string
          id?: string
          prova_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_prova_cargos_cargo_fkey"
            columns: ["edital_cargo_id", "edital_id"]
            isOneToOne: false
            referencedRelation: "edital_cargos"
            referencedColumns: ["id", "edital_id"]
          },
          {
            foreignKeyName: "edital_prova_cargos_prova_fkey"
            columns: ["prova_id", "edital_id"]
            isOneToOne: false
            referencedRelation: "edital_provas"
            referencedColumns: ["id", "edital_id"]
          },
        ]
      }
      edital_provas: {
        Row: {
          created_at: string
          created_by: string | null
          edital_id: string
          id: string
          ordem: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          edital_id: string
          id?: string
          ordem: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edital_id?: string
          id?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_provas_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      edital_regra_prova_objetiva: {
        Row: {
          created_at: string
          created_by: string | null
          duracao_minutos: number | null
          edital_id: string
          nota_corte_percentual: number | null
          permite_zerar_area: boolean | null
          tempo_minimo_levar_caderno_minutos: number | null
          tempo_minimo_permanencia_minutos: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          duracao_minutos?: number | null
          edital_id: string
          nota_corte_percentual?: number | null
          permite_zerar_area?: boolean | null
          tempo_minimo_levar_caderno_minutos?: number | null
          tempo_minimo_permanencia_minutos?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          duracao_minutos?: number | null
          edital_id?: string
          nota_corte_percentual?: number | null
          permite_zerar_area?: boolean | null
          tempo_minimo_levar_caderno_minutos?: number | null
          tempo_minimo_permanencia_minutos?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edital_regra_prova_objetiva_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: true
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      email_atualizacao_log: {
        Row: {
          colaborador_id: string
          email: string
          error_message: string | null
          id: string
          prova_id: string
          sent_at: string
          sent_by: string | null
          status: string
        }
        Insert: {
          colaborador_id: string
          email: string
          error_message?: string | null
          id?: string
          prova_id: string
          sent_at?: string
          sent_by?: string | null
          status: string
        }
        Update: {
          colaborador_id?: string
          email?: string
          error_message?: string | null
          id?: string
          prova_id?: string
          sent_at?: string
          sent_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_atualizacao_log_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_atualizacao_log_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
        ]
      }
      funcoes_colaboradores: {
        Row: {
          cargo_cbo: string | null
          cargo_descricao: string | null
          cargo_editavel: boolean | null
          cargo_nome: string
          created_at: string | null
          created_by: string | null
          fiscal_de_sala: boolean
          id: string
          updated_at: string | null
        }
        Insert: {
          cargo_cbo?: string | null
          cargo_descricao?: string | null
          cargo_editavel?: boolean | null
          cargo_nome: string
          created_at?: string | null
          created_by?: string | null
          fiscal_de_sala?: boolean
          id?: string
          updated_at?: string | null
        }
        Update: {
          cargo_cbo?: string | null
          cargo_descricao?: string | null
          cargo_editavel?: boolean | null
          cargo_nome?: string
          created_at?: string | null
          created_by?: string | null
          fiscal_de_sala?: boolean
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      inscricao_config: {
        Row: {
          created_at: string
          documentacao_isencao_vale_para_um_cargo: boolean | null
          edital_id: string
          limite_envelopes_por_candidato: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          documentacao_isencao_vale_para_um_cargo?: boolean | null
          edital_id: string
          limite_envelopes_por_candidato?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          documentacao_isencao_vale_para_um_cargo?: boolean | null
          edital_id?: string
          limite_envelopes_por_candidato?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inscricao_config_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: true
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      log_email_autoinformado: {
        Row: {
          aviso_admins_em: string | null
          chave_origem: string | null
          colab_nome: string
          colaborador_id: string | null
          criado_em: string
          email_informado: string
          id: string
          origem: string
        }
        Insert: {
          aviso_admins_em?: string | null
          chave_origem?: string | null
          colab_nome: string
          colaborador_id?: string | null
          criado_em?: string
          email_informado: string
          id?: string
          origem: string
        }
        Update: {
          aviso_admins_em?: string | null
          chave_origem?: string | null
          colab_nome?: string
          colaborador_id?: string | null
          criado_em?: string
          email_informado?: string
          id?: string
          origem?: string
        }
        Relationships: [
          {
            foreignKeyName: "log_email_autoinformado_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      log_envio_link_acesso: {
        Row: {
          colab_nome: string | null
          colaborador_id: string | null
          criado_em: string
          email: string
          id: string
          motivo_falha: string | null
          origem: string
          sucesso: boolean
          tipo_usado: string
        }
        Insert: {
          colab_nome?: string | null
          colaborador_id?: string | null
          criado_em?: string
          email: string
          id?: string
          motivo_falha?: string | null
          origem: string
          sucesso: boolean
          tipo_usado: string
        }
        Update: {
          colab_nome?: string | null
          colaborador_id?: string | null
          criado_em?: string
          email?: string
          id?: string
          motivo_falha?: string | null
          origem?: string
          sucesso?: boolean
          tipo_usado?: string
        }
        Relationships: [
          {
            foreignKeyName: "log_envio_link_acesso_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      log_reset_senha: {
        Row: {
          alvo_email: string | null
          alvo_user_id: string | null
          colab_nome: string
          colaborador_id: string | null
          criado_em: string
          executado_por: string | null
          executado_por_email: string | null
          id: string
        }
        Insert: {
          alvo_email?: string | null
          alvo_user_id?: string | null
          colab_nome: string
          colaborador_id?: string | null
          criado_em?: string
          executado_por?: string | null
          executado_por_email?: string | null
          id?: string
        }
        Update: {
          alvo_email?: string | null
          alvo_user_id?: string | null
          colab_nome?: string
          colaborador_id?: string | null
          criado_em?: string
          executado_por?: string | null
          executado_por_email?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "log_reset_senha_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_colaboradores_unidade: {
        Row: {
          created_at: string | null
          created_by: string | null
          funcao_id: string
          id: string
          prova_unidade_id: string
          quantidade_meta: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          funcao_id: string
          id?: string
          prova_unidade_id: string
          quantidade_meta?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          funcao_id?: string
          id?: string
          prova_unidade_id?: string
          quantidade_meta?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_colaboradores_unidade_funcao_id_fkey"
            columns: ["funcao_id"]
            isOneToOne: false
            referencedRelation: "funcoes_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_colaboradores_unidade_prova_unidade_id_fkey"
            columns: ["prova_unidade_id"]
            isOneToOne: false
            referencedRelation: "prova_unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      ocorrencias_colaborador: {
        Row: {
          colaborador_id: string
          created_at: string
          created_by: string | null
          data_ocorrencia: string
          descricao: string
          falta: boolean
          funcao_id_congelada: string | null
          id: string
          prova_id: string
          prova_unidade_id: string
          salas_fiscal_1_congeladas: string[]
          salas_fiscal_2_congeladas: string[]
          substituido: number
          substituto_id: string | null
          tipo_ocorrencia: string | null
          updated_at: string
          valor_pagamento_congelado: number | null
        }
        Insert: {
          colaborador_id: string
          created_at?: string
          created_by?: string | null
          data_ocorrencia?: string
          descricao: string
          falta?: boolean
          funcao_id_congelada?: string | null
          id?: string
          prova_id: string
          prova_unidade_id: string
          salas_fiscal_1_congeladas?: string[]
          salas_fiscal_2_congeladas?: string[]
          substituido?: number
          substituto_id?: string | null
          tipo_ocorrencia?: string | null
          updated_at?: string
          valor_pagamento_congelado?: number | null
        }
        Update: {
          colaborador_id?: string
          created_at?: string
          created_by?: string | null
          data_ocorrencia?: string
          descricao?: string
          falta?: boolean
          funcao_id_congelada?: string | null
          id?: string
          prova_id?: string
          prova_unidade_id?: string
          salas_fiscal_1_congeladas?: string[]
          salas_fiscal_2_congeladas?: string[]
          substituido?: number
          substituto_id?: string | null
          tipo_ocorrencia?: string | null
          updated_at?: string
          valor_pagamento_congelado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ocorrencias_colaborador_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_colaborador_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_colaborador_funcao_id_congelada_fkey"
            columns: ["funcao_id_congelada"]
            isOneToOne: false
            referencedRelation: "funcoes_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_colaborador_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_colaborador_prova_unidade_id_fkey"
            columns: ["prova_unidade_id"]
            isOneToOne: false
            referencedRelation: "prova_unidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_colaborador_substituto_id_fkey"
            columns: ["substituto_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      prova_unidade_edit_locks: {
        Row: {
          id: string
          last_activity: string
          locked_at: string
          prova_unidade_id: string
          user_id: string
          user_name: string
        }
        Insert: {
          id?: string
          last_activity?: string
          locked_at?: string
          prova_unidade_id: string
          user_id: string
          user_name: string
        }
        Update: {
          id?: string
          last_activity?: string
          locked_at?: string
          prova_unidade_id?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "prova_unidade_edit_locks_prova_unidade_id_fkey"
            columns: ["prova_unidade_id"]
            isOneToOne: true
            referencedRelation: "prova_unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      prova_unidades: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          ocorrencias_encerradas: boolean
          ocorrencias_encerradas_at: string | null
          ocorrencias_encerradas_by: string | null
          prova_id: string
          unidade_finalizada: boolean
          unidade_finalizada_at: string | null
          unidade_finalizada_by: string | null
          unidade_id: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          ocorrencias_encerradas?: boolean
          ocorrencias_encerradas_at?: string | null
          ocorrencias_encerradas_by?: string | null
          prova_id: string
          unidade_finalizada?: boolean
          unidade_finalizada_at?: string | null
          unidade_finalizada_by?: string | null
          unidade_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          ocorrencias_encerradas?: boolean
          ocorrencias_encerradas_at?: string | null
          ocorrencias_encerradas_by?: string | null
          prova_id?: string
          unidade_finalizada?: boolean
          unidade_finalizada_at?: string | null
          unidade_finalizada_by?: string | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prova_unidades_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prova_unidades_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades_prova"
            referencedColumns: ["id"]
          },
        ]
      }
      provas: {
        Row: {
          created_at: string | null
          created_by: string | null
          edital_id: string | null
          finalizada_at: string | null
          id: string
          prova_cabecalho_linha1: string | null
          prova_cabecalho_linha2: string | null
          prova_data: string | null
          prova_edital: string
          prova_finalizada: boolean
          prova_hora_final: string | null
          prova_hora_inicio: string | null
          prova_n_candidatos: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          edital_id?: string | null
          finalizada_at?: string | null
          id?: string
          prova_cabecalho_linha1?: string | null
          prova_cabecalho_linha2?: string | null
          prova_data?: string | null
          prova_edital: string
          prova_finalizada?: boolean
          prova_hora_final?: string | null
          prova_hora_inicio?: string | null
          prova_n_candidatos?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          edital_id?: string | null
          finalizada_at?: string | null
          id?: string
          prova_cabecalho_linha1?: string | null
          prova_cabecalho_linha2?: string | null
          prova_data?: string | null
          prova_edital?: string
          prova_finalizada?: boolean
          prova_hora_final?: string | null
          prova_hora_inicio?: string | null
          prova_n_candidatos?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provas_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_cotas_raciais: {
        Row: {
          created_at: string
          edital_id: string
          exige_autodeclaracao_datada_assinada: boolean | null
          lei_base: string | null
          percentual_reserva: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          edital_id: string
          exige_autodeclaracao_datada_assinada?: boolean | null
          lei_base?: string | null
          percentual_reserva?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          edital_id?: string
          exige_autodeclaracao_datada_assinada?: boolean | null
          lei_base?: string | null
          percentual_reserva?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regras_cotas_raciais_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: true
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_isencao: {
        Row: {
          created_at: string
          edital_id: string
          id: string
          lei_referencia: string | null
          minimo_doacoes_sangue_12m: number | null
          observacao: string | null
          ordem: number
          redome_exige_ano_vigente: boolean | null
          tipo_criterio: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          edital_id: string
          id?: string
          lei_referencia?: string | null
          minimo_doacoes_sangue_12m?: number | null
          observacao?: string | null
          ordem?: number
          redome_exige_ano_vigente?: boolean | null
          tipo_criterio: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          edital_id?: string
          id?: string
          lei_referencia?: string | null
          minimo_doacoes_sangue_12m?: number | null
          observacao?: string | null
          ordem?: number
          redome_exige_ano_vigente?: boolean | null
          tipo_criterio?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regras_isencao_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_lactantes: {
        Row: {
          created_at: string
          edital_id: string
          exige_acompanhante_maior: boolean | null
          idade_maxima_lactente_meses: number | null
          intervalos_permitidos: number | null
          permite_compensacao_tempo: boolean | null
          tempo_maximo_compensacao_minutos: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          edital_id: string
          exige_acompanhante_maior?: boolean | null
          idade_maxima_lactente_meses?: number | null
          intervalos_permitidos?: number | null
          permite_compensacao_tempo?: boolean | null
          tempo_maximo_compensacao_minutos?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          edital_id?: string
          exige_acompanhante_maior?: boolean | null
          idade_maxima_lactente_meses?: number | null
          intervalos_permitidos?: number | null
          permite_compensacao_tempo?: boolean | null
          tempo_maximo_compensacao_minutos?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regras_lactantes_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: true
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_pcd: {
        Row: {
          aceita_laudo_indeterminado: boolean | null
          created_at: string
          edital_id: string
          leis_base: string | null
          local_pericia: string | null
          obriga_rubrica_todas_folhas: boolean | null
          percentual_reserva: number | null
          updated_at: string
          validade_meses_laudo_temporario: number | null
        }
        Insert: {
          aceita_laudo_indeterminado?: boolean | null
          created_at?: string
          edital_id: string
          leis_base?: string | null
          local_pericia?: string | null
          obriga_rubrica_todas_folhas?: boolean | null
          percentual_reserva?: number | null
          updated_at?: string
          validade_meses_laudo_temporario?: number | null
        }
        Update: {
          aceita_laudo_indeterminado?: boolean | null
          created_at?: string
          edital_id?: string
          leis_base?: string | null
          local_pericia?: string | null
          obriga_rubrica_todas_folhas?: boolean | null
          percentual_reserva?: number | null
          updated_at?: string
          validade_meses_laudo_temporario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "regras_pcd_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: true
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_vista_prova: {
        Row: {
          created_at: string
          edital_id: string
          email_solicitacao: string | null
          exige_termo_visita_assinado: boolean | null
          intersticio_minimo_horas: number | null
          tipo_procedimento: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          edital_id: string
          email_solicitacao?: string | null
          exige_termo_visita_assinado?: boolean | null
          intersticio_minimo_horas?: number | null
          tipo_procedimento?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          edital_id?: string
          email_solicitacao?: string | null
          exige_termo_visita_assinado?: boolean | null
          intersticio_minimo_horas?: number | null
          tipo_procedimento?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regras_vista_prova_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: true
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      reivindicacao_rate_limit: {
        Row: {
          chave: string
          created_at: string
          escopo: string
          id: number
        }
        Insert: {
          chave: string
          created_at?: string
          escopo: string
          id?: never
        }
        Update: {
          chave?: string
          created_at?: string
          escopo?: string
          id?: never
        }
        Relationships: []
      }
      sala_prova: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          sala_andar: number | null
          sala_capacidade: number
          sala_descricao: string | null
          sala_fk_unidade: string
          sala_numero: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          sala_andar?: number | null
          sala_capacidade: number
          sala_descricao?: string | null
          sala_fk_unidade: string
          sala_numero: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          sala_andar?: number | null
          sala_capacidade?: number
          sala_descricao?: string | null
          sala_fk_unidade?: string
          sala_numero?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sala_prova_sala_fk_unidade_fkey"
            columns: ["sala_fk_unidade"]
            isOneToOne: false
            referencedRelation: "unidades_prova"
            referencedColumns: ["id"]
          },
        ]
      }
      salas_prova_distribuidas: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          prova_id: string
          sala_andar: number | null
          sala_capacidade: number
          sala_descricao: string | null
          sala_fiscal_1: string | null
          sala_fiscal_2: string | null
          sala_fk_unidade: string
          sala_numero: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          prova_id: string
          sala_andar?: number | null
          sala_capacidade: number
          sala_descricao?: string | null
          sala_fiscal_1?: string | null
          sala_fiscal_2?: string | null
          sala_fk_unidade: string
          sala_numero: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          prova_id?: string
          sala_andar?: number | null
          sala_capacidade?: number
          sala_descricao?: string | null
          sala_fiscal_1?: string | null
          sala_fiscal_2?: string | null
          sala_fk_unidade?: string
          sala_numero?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "salas_prova_distribuidas_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salas_prova_distribuidas_sala_fiscal_1_fkey"
            columns: ["sala_fiscal_1"]
            isOneToOne: false
            referencedRelation: "colaboradores_prova"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salas_prova_distribuidas_sala_fiscal_2_fkey"
            columns: ["sala_fiscal_2"]
            isOneToOne: false
            referencedRelation: "colaboradores_prova"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salas_prova_distribuidas_sala_fk_unidade_fkey"
            columns: ["sala_fk_unidade"]
            isOneToOne: false
            referencedRelation: "unidades_prova"
            referencedColumns: ["id"]
          },
        ]
      }
      saude_banco: {
        Row: {
          batidas: number
          dia: string
          primeira_batida: string
          ultima_batida: string
        }
        Insert: {
          batidas?: number
          dia?: string
          primeira_batida?: string
          ultima_batida?: string
        }
        Update: {
          batidas?: number
          dia?: string
          primeira_batida?: string
          ultima_batida?: string
        }
        Relationships: []
      }
      territorialidade_abrangencia: {
        Row: {
          bairro: string | null
          created_at: string
          edital_id: string
          id: string
          logradouro: string
          ordem: number
          unidade_lotacao_id: string
          updated_at: string
        }
        Insert: {
          bairro?: string | null
          created_at?: string
          edital_id: string
          id?: string
          logradouro: string
          ordem?: number
          unidade_lotacao_id: string
          updated_at?: string
        }
        Update: {
          bairro?: string | null
          created_at?: string
          edital_id?: string
          id?: string
          logradouro?: string
          ordem?: number
          unidade_lotacao_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "territorialidade_abrangencia_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: false
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territorialidade_abrangencia_unidade_lotacao_id_fkey"
            columns: ["unidade_lotacao_id"]
            isOneToOne: false
            referencedRelation: "unidades_lotacao"
            referencedColumns: ["id"]
          },
        ]
      }
      titulos_config: {
        Row: {
          carater_classificatorio: boolean | null
          created_at: string
          dias_conclusao_antes_fim_inscricoes: number | null
          edital_id: string
          exige_historico_escolar: boolean | null
          exige_reconhecimento_mec_cne: boolean | null
          exige_revalidacao_diploma_estrangeiro: boolean | null
          exige_traducao_juramentada: boolean | null
          teto_maximo_pontos: number | null
          updated_at: string
        }
        Insert: {
          carater_classificatorio?: boolean | null
          created_at?: string
          dias_conclusao_antes_fim_inscricoes?: number | null
          edital_id: string
          exige_historico_escolar?: boolean | null
          exige_reconhecimento_mec_cne?: boolean | null
          exige_revalidacao_diploma_estrangeiro?: boolean | null
          exige_traducao_juramentada?: boolean | null
          teto_maximo_pontos?: number | null
          updated_at?: string
        }
        Update: {
          carater_classificatorio?: boolean | null
          created_at?: string
          dias_conclusao_antes_fim_inscricoes?: number | null
          edital_id?: string
          exige_historico_escolar?: boolean | null
          exige_reconhecimento_mec_cne?: boolean | null
          exige_revalidacao_diploma_estrangeiro?: boolean | null
          exige_traducao_juramentada?: boolean | null
          teto_maximo_pontos?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "titulos_config_edital_id_fkey"
            columns: ["edital_id"]
            isOneToOne: true
            referencedRelation: "editais"
            referencedColumns: ["id"]
          },
        ]
      }
      titulos_itens: {
        Row: {
          area_exigida: string | null
          carga_horaria_minima_horas: number | null
          created_at: string
          descricao: string
          edital_cargo_id: string
          id: string
          nivel: string
          ordem: number
          pontos_maximo: number
          pontos_minimo: number
          updated_at: string
        }
        Insert: {
          area_exigida?: string | null
          carga_horaria_minima_horas?: number | null
          created_at?: string
          descricao: string
          edital_cargo_id: string
          id?: string
          nivel: string
          ordem?: number
          pontos_maximo: number
          pontos_minimo: number
          updated_at?: string
        }
        Update: {
          area_exigida?: string | null
          carga_horaria_minima_horas?: number | null
          created_at?: string
          descricao?: string
          edital_cargo_id?: string
          id?: string
          nivel?: string
          ordem?: number
          pontos_maximo?: number
          pontos_minimo?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "titulos_itens_edital_cargo_id_fkey"
            columns: ["edital_cargo_id"]
            isOneToOne: false
            referencedRelation: "edital_cargos"
            referencedColumns: ["id"]
          },
        ]
      }
      unidades_lotacao: {
        Row: {
          bairro: string | null
          created_at: string
          created_by: string | null
          endereco: string | null
          id: string
          nome: string
          sigla: string | null
          updated_at: string
        }
        Insert: {
          bairro?: string | null
          created_at?: string
          created_by?: string | null
          endereco?: string | null
          id?: string
          nome: string
          sigla?: string | null
          updated_at?: string
        }
        Update: {
          bairro?: string | null
          created_at?: string
          created_by?: string | null
          endereco?: string | null
          id?: string
          nome?: string
          sigla?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      unidades_prova: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          unid_nome: string
          unid_sigla: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          unid_nome: string
          unid_sigla: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          unid_nome?: string
          unid_sigla?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      valores_funcao_prova: {
        Row: {
          created_at: string | null
          created_by: string | null
          funcao_id: string
          id: string
          prova_id: string
          updated_at: string | null
          valor_pagamento: number
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          funcao_id: string
          id?: string
          prova_id: string
          updated_at?: string | null
          valor_pagamento?: number
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          funcao_id?: string
          id?: string
          prova_id?: string
          updated_at?: string | null
          valor_pagamento?: number
        }
        Relationships: [
          {
            foreignKeyName: "valores_funcao_prova_funcao_id_fkey"
            columns: ["funcao_id"]
            isOneToOne: false
            referencedRelation: "funcoes_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valores_funcao_prova_prova_id_fkey"
            columns: ["prova_id"]
            isOneToOne: false
            referencedRelation: "provas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_prova_unidade_lock: {
        Args: { p_prova_unidade_id: string }
        Returns: {
          locked_by_name: string
          locked_since: string
          success: boolean
        }[]
      }
      acrescentar_area_prova_do_edital: {
        Args: { p_edital_id: string; p_nome: string }
        Returns: string
      }
      acrescentar_atribuicao: {
        Args: { p_cargo_id: string; p_texto: string }
        Returns: string
      }
      acrescentar_atribuicao_do_edital: {
        Args: { p_edital_cargo_id: string; p_texto: string }
        Returns: string
      }
      acrescentar_prova_do_edital: {
        Args: { p_edital_id: string }
        Returns: string
      }
      aplicar_edital_modelo: {
        Args: { p_capitulos_alvo?: string[]; p_destino: string }
        Returns: number
      }
      aplicar_plano_de_alocacao: {
        Args: { p_plano: Json; p_prova_id: string }
        Returns: {
          alocados: number
          fora_do_automatico: number
          pendentes_especiais: number
          preservados: number
          sem_sala: number
        }[]
      }
      assign_coordenador_role: {
        Args: {
          p_colaborador_prova_id: string
          p_prova_id: string
          p_user_id: string
        }
        Returns: string
      }
      bloco_do_candidato: {
        Args: { p_pcd: boolean; p_sala_especial: string }
        Returns: string
      }
      buscar_colaboradores_para_alocacao: {
        Args: {
          p_excluir_prova_unidade_id?: string
          p_limite?: number
          p_prova_id: string
          p_termo?: string
        }
        Returns: {
          alocado_prova_unidade_id: string
          alocado_unid_sigla: string
          colab_cpf: string
          colab_nome_completo: string
          id: string
        }[]
      }
      candidato_pede_atendimento_especial: {
        Args: { p_pcd: boolean; p_sala_especial: string }
        Returns: boolean
      }
      candidatos_da_prova: {
        Args: {
          p_busca?: string
          p_cargo_id?: string
          p_pagina?: number
          p_por_pagina?: number
          p_prova_id: string
          p_sem_sala?: boolean
        }
        Returns: {
          alocacao_id: string
          bloco: string
          candidato_id: string
          cargo_nome: string
          fora_do_automatico: boolean
          n_inscricao: string
          nome: string
          origem: string
          portador_deficiencia: boolean
          sala_especial: string
          sala_id: string
          total: number
        }[]
      }
      cargos_pendentes_da_prova: {
        Args: { p_prova_id: string }
        Returns: {
          a_distribuir: number
          cargo_id: string
          cargo_nome: string
          especiais: number
          fora_com_sala: number
          fora_do_automatico: number
          ja_alocados: number
          pcd_a_distribuir: number
          sala_especial_a_distribuir: number
          total: number
        }[]
      }
      colab_nome_busca: {
        Args: { "": Database["public"]["Tables"]["colaboradores"]["Row"] }
        Returns: {
          error: true
        } & "the function public.colab_nome_busca with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
      }
      conceder_coordenador: {
        Args: { p_colaborador_prova_id: string }
        Returns: string
      }
      contar_alocados_por_sala: {
        Args: { p_prova_id: string }
        Returns: {
          manuais: number
          sala_id: string
          total: number
        }[]
      }
      contar_alocados_por_unidade: {
        Args: { p_prova_id: string }
        Returns: {
          manuais: number
          total: number
          unidade_id: string
        }[]
      }
      contar_candidatos_por_edital: {
        Args: never
        Returns: {
          edital_id: string
          total: number
        }[]
      }
      desvincular_unidade_da_prova: {
        Args: { p_prova_unidade_id: string }
        Returns: undefined
      }
      emails_dos_admins: {
        Args: never
        Returns: {
          email: string
        }[]
      }
      encerrar_ocorrencias_unidade: {
        Args: { p_prova_unidade_id: string }
        Returns: boolean
      }
      especiais_da_prova: {
        Args: { p_prova_id: string }
        Returns: {
          candidato_id: string
          cargo: string
          n_inscricao: string
          nome: string
          origem: string
          portador_deficiencia: boolean
          sala_especial: string
          sala_id: string
        }[]
      }
      excluir_cargo: { Args: { p_cargo_id: string }; Returns: undefined }
      excluir_ocorrencia_colaborador: {
        Args: { p_ocorrencia_id: string }
        Returns: Json
      }
      finalizar_prova: { Args: { p_prova_id: string }; Returns: boolean }
      finalizar_prova_unidade: {
        Args: { p_prova_unidade_id: string }
        Returns: boolean
      }
      funcoes_em_uso: { Args: never; Returns: string[] }
      get_coordenador_colaboradores: {
        Args: { p_user_id: string }
        Returns: string[]
      }
      get_coordenador_prova_ids: {
        Args: { p_user_id: string }
        Returns: string[]
      }
      get_coordenador_prova_unidade_ids: {
        Args: { p_user_id: string }
        Returns: string[]
      }
      get_meu_colaborador: {
        Args: never
        Returns: {
          agencia: string
          agencia_dv: string
          codigo_banco: string
          colab_bairro: string
          colab_cep: string
          colab_chave_pix: string
          colab_cidade: string
          colab_complemento_endereco: string
          colab_cpf: string
          colab_data_nascimento: string
          colab_deficiente: boolean
          colab_email: string
          colab_estado_civil: number
          colab_grau_instrucao: number
          colab_matricula: string
          colab_nacionalidade: string
          colab_nome_completo: string
          colab_numero_casa: number
          colab_pis: string
          colab_raca: number
          colab_rua: string
          colab_telefone: number
          conta: string
          conta_dv: string
          id: string
          tipo_conta: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hash_password: { Args: { password: string }; Returns: string }
      importar_abrangencia_da_unidade: {
        Args: {
          p_edital_id: string
          p_linhas: Json
          p_unidade_lotacao_id: string
        }
        Returns: number
      }
      is_coordenador_prova: {
        Args: { p_prova_id: string; p_user_id: string }
        Returns: boolean
      }
      meu_colaborador_id: { Args: never; Returns: string }
      puxar_cargo_do_cadastro: {
        Args: { p_edital_cargo_id: string }
        Returns: undefined
      }
      reabrir_prova: { Args: { p_prova_id: string }; Returns: boolean }
      reabrir_prova_unidade: {
        Args: { p_prova_unidade_id: string }
        Returns: boolean
      }
      recusa_alocacao_se_finalizada: {
        Args: { p_prova_id: string; p_unidade_id: string }
        Returns: undefined
      }
      recusa_fiscal_de_sala_invalido: {
        Args: { p_fiscal: string; p_sala_id: string }
        Returns: undefined
      }
      recusa_sala_se_finalizada: {
        Args: { p_prova_id: string; p_unidade_id: string }
        Returns: undefined
      }
      registrar_batida_saude: { Args: never; Returns: string }
      registrar_email_do_proprio_cadastro: {
        Args: {
          p_chave_origem?: string
          p_cpf: string
          p_email: string
          p_origem?: string
        }
        Returns: {
          auditoria_id: string
          colaborador_id: string
          nome: string
        }[]
      }
      registrar_ocorrencia_colaborador: {
        Args: {
          p_colaborador_id: string
          p_data_ocorrencia: string
          p_descricao: string
          p_efeito?: string
          p_prova_unidade_id: string
          p_substituto_id?: string
          p_tipo_ocorrencia: string
        }
        Returns: {
          colaborador_id: string
          created_at: string
          created_by: string | null
          data_ocorrencia: string
          descricao: string
          falta: boolean
          funcao_id_congelada: string | null
          id: string
          prova_id: string
          prova_unidade_id: string
          salas_fiscal_1_congeladas: string[]
          salas_fiscal_2_congeladas: string[]
          substituido: number
          substituto_id: string | null
          tipo_ocorrencia: string | null
          updated_at: string
          valor_pagamento_congelado: number | null
        }
        SetofOptions: {
          from: "*"
          to: "ocorrencias_colaborador"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      registrar_tentativa: {
        Args: {
          p_chave: string
          p_escopo: string
          p_janela: string
          p_max: number
        }
        Returns: boolean
      }
      release_prova_unidade_lock: {
        Args: { p_prova_unidade_id: string }
        Returns: boolean
      }
      reordenar_atribuicoes: {
        Args: { p_cargo_id: string; p_ids: string[] }
        Returns: undefined
      }
      reordenar_atribuicoes_do_edital: {
        Args: { p_edital_cargo_id: string; p_ids: string[] }
        Returns: undefined
      }
      reordenar_do_edital: {
        Args: { p_edital_id: string; p_ids: string[]; p_tabela: string }
        Returns: undefined
      }
      reordenar_itens_do_capitulo: {
        Args: { p_capitulo_chave: string; p_edital_id: string; p_ids: string[] }
        Returns: undefined
      }
      revogar_coordenador: { Args: { p_user_id: string }; Returns: undefined }
      rotulo_do_bloco: { Args: { p_bloco: string }; Returns: string }
      salvar_salas_distribuidas: { Args: { p_salas: Json }; Returns: number }
      totais_da_prova: {
        Args: { p_prova_id: string; p_prova_unidade_ids?: string[] }
        Returns: {
          funcao_id: string
          funcao_nome: string
          meta: number
          ocupadas: number
          prova_unidade_id: string
          unid_nome: string
          unid_sigla: string
          unidade_finalizada: boolean
        }[]
      }
      totais_do_dashboard: {
        Args: never
        Returns: {
          capacidade_total: number
          colaboradores_atuaram: number
        }[]
      }
      trocar_candidatos_do_edital: {
        Args: {
          p_edital_id: string
          p_importacao_id: string
          p_relatorio: Json
          p_total_esperado: number
        }
        Returns: {
          inseridos: number
          removidos: number
        }[]
      }
      update_meu_colaborador: {
        Args: {
          p_bairro: string
          p_cep: string
          p_chave_pix: string
          p_cidade: string
          p_complemento: string
          p_cpf: string
          p_data_nascimento: string
          p_deficiente: boolean
          p_email: string
          p_estado_civil: number
          p_grau_instrucao: number
          p_matricula: string
          p_nacionalidade: string
          p_nome_completo: string
          p_numero_casa: number
          p_pis: string
          p_raca: number
          p_rua: string
          p_telefone: number
        }
        Returns: boolean
      }
      update_meus_dados_bancarios: {
        Args: {
          p_agencia: string
          p_agencia_dv: string
          p_codigo_banco: string
          p_conta: string
          p_conta_dv: string
          p_tipo_conta: string
        }
        Returns: boolean
      }
      update_prova_unidade_lock_activity: {
        Args: { p_prova_unidade_id: string }
        Returns: boolean
      }
      vincular_colaborador_a_conta: {
        Args: { p_email: string; p_user_id: string }
        Returns: string
      }
      vincular_unidade_a_prova: {
        Args: { p_prova_id: string; p_unidade_id: string }
        Returns: string
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "user"
        | "coordenador"
        | "superadmin"
        | "colaborador"
        | "financeiro"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: [
        "admin",
        "user",
        "coordenador",
        "superadmin",
        "colaborador",
        "financeiro",
      ],
    },
  },
} as const

