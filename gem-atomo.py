def atomic_simulator():
    print("--- Simulador Quântico: Tabela Periódica Completa ---")
    print("Suporte estendido para todas as camadas (K a Q) e subníveis (s, p, d, f).\n")
    
    # Esta é a mágica do Diagrama de Linus Pauling (Princípio de Aufbau)
    # Criamos uma lista com a ordem exata de energia. 
    # Cada item é uma Tupla: ('Nome_Subnivel', capacidade_maxima, 'Camada_Principal')
    pauling_order = [
        ('1s', 2, 'K'),
        ('2s', 2, 'L'),
        ('2p', 6, 'L'),
        ('3s', 2, 'M'),
        ('3p', 6, 'M'),
        ('4s', 2, 'N'),
        ('3d', 10, 'M'),
        ('4p', 6, 'N'),
        ('5s', 2, 'O'),
        ('4d', 10, 'N'),
        ('5p', 6, 'O'),
        ('6s', 2, 'P'),
        ('4f', 14, 'N'),
        ('5d', 10, 'O'),
        ('6p', 6, 'P'),
        ('7s', 2, 'Q'),
        ('5f', 14, 'O'),
        ('6d', 10, 'P'),
        ('7p', 6, 'Q')
    ]
    
    while True:
        try:
            user_input = input("Quantos elétrons tem o seu átomo? (Digite um número de 1 a 118, ou 'fechar' para sair): ")
            
            # Verifica a condição de saída ANTES de tentar converter para número
            if user_input.strip().lower() in ['fechar', 'encerrar', 'finalizar']:
                print("\n>> Desligando o microscópio virtual. Até a próxima exploração espacial!")
                break
                
            total_electrons = int(user_input)
            
            if total_electrons < 1:
                print(">> Anomalia detectada: Um átomo não pode ter menos que 1 elétron.\n")
            elif total_electrons > 118:
                print(">> Aviso de sobrecarga! O elemento mais pesado sintetizado pela humanidade até hoje é o Oganessônio (Z=118). Por favor, insira um número até 118.\n")
            else:
                print(f"\n[✓] Sucesso! Calculando orbitais para um átomo com {total_electrons} elétron(s)...")
                
                # Dicionário para guardar a distribuição das camadas principais
                camadas = {'K': 0, 'L': 0, 'M': 0, 'N': 0, 'O': 0, 'P': 0, 'Q': 0}
                
                # Lista para guardar como a configuração eletrônica final vai ficar
                configuracao_eletronica = []
                
                restantes = total_electrons
                
                # --- DISTRIBUIÇÃO (Looping pelo Diagrama de Linus Pauling) ---
                # Essa estrutura substitui a necessidade de escrever as regras "na mão" 19 vezes!
                for subnivel, max_eletrons, camada in pauling_order:
                    if restantes <= 0:
                        break # Se não tem mais elétrons para distribuir, para o loop!
                        
                    preenchimento = min(restantes, max_eletrons)
                    configuracao_eletronica.append(f"{subnivel}{preenchimento}")
                    camadas[camada] += preenchimento
                    restantes -= preenchimento
                
                # --- IDENTIFICANDO A CAMADA DE VALÊNCIA ---
                # A camada de valência é a camada mais externa (última na sequência K->Q) que possui elétrons.
                camada_valencia = ""
                eletrons_valencia = 0
                for camada in ['K', 'L', 'M', 'N', 'O', 'P', 'Q']:
                    if camadas[camada] > 0:
                        camada_valencia = camada
                        eletrons_valencia = camadas[camada]

                # --- EXIBIÇÃO DOS RESULTADOS ---
                print("\n=== DISTRIBUIÇÃO POR CAMADAS PRINCIPAIS ===")
                for camada in ['K', 'L', 'M', 'N', 'O', 'P', 'Q']:
                    qtd = camadas[camada]
                    if qtd > 0:
                        print(f"Camada {camada}: {qtd} elétron(s)")
                
                print(f"\n[*] CAMADA DE VALÊNCIA: Camada {camada_valencia} contendo {eletrons_valencia} elétron(s).")
                
                print("\n=== DISTRIBUIÇÃO POR SUBCAMADAS ===")
                print("Ordem de Preenchimento (Energia): " + " ".join(configuracao_eletronica))
                
                print("\nSimulação concluída com sucesso!")
                print("-" * 60 + "\n")
                
        except ValueError:
            print(">> Erro de observação: O universo é quantizado! Insira um número inteiro válido.\n")
        except (EOFError, KeyboardInterrupt):
            print("\n>> Simulação interrompida à força. Desligando o microscópio virtual...")
            break

if __name__ == "__main__":
    atomic_simulator()
