using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;

internal static class IniciarServidor
{
    private static int Main()
    {
        string pasta = AppDomain.CurrentDomain.BaseDirectory;
        string servidor = Path.Combine(pasta, "server.js");

        if (!File.Exists(servidor))
        {
            Pausar("Não foi possível encontrar server.js na pasta do executável.");
            return 1;
        }

        string portaConfigurada = Environment.GetEnvironmentVariable("PORT");
        int porta = 3000;
        if (!String.IsNullOrEmpty(portaConfigurada) && !int.TryParse(portaConfigurada, out porta))
        {
            porta = 0;
        }

        try
        {
            if (porta > 0 && porta <= 65535)
            {
                TcpListener testePorta = new TcpListener(IPAddress.Loopback, porta);
                testePorta.Start();
                testePorta.Stop();
            }
        }
        catch (SocketException)
        {
            Pausar("A porta " + porta + " já está em uso. O servidor pode já estar aberto. Acesse http://localhost:" + porta);
            return 1;
        }

        try
        {
            ProcessStartInfo inicio = new ProcessStartInfo
            {
                FileName = "node",
                Arguments = "\"server.js\"",
                WorkingDirectory = pasta,
                UseShellExecute = false
            };

            using (Process processo = Process.Start(inicio))
            {
                processo.WaitForExit();
                if (processo.ExitCode != 0)
                {
                    Pausar("O servidor terminou com erro. Confira a mensagem acima. Pressione qualquer tecla para fechar.");
                }
                return processo.ExitCode;
            }
        }
        catch (Exception erro)
        {
            Pausar("Não foi possível iniciar o servidor. Verifique se o Node.js está instalado.\n" + erro.Message);
            return 1;
        }
    }

    private static void Pausar(string mensagem)
    {
        Console.Error.WriteLine(mensagem);
        Console.ReadKey();
    }
}
