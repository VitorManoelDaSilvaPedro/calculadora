using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Primitives;

namespace Calculadora.Web;

/// <summary>
/// Provedor dos arquivos públicos do wwwroot que esconde o index.html.
/// No Laravel o index.html não existia como arquivo público: a página só era servida em "/".
/// A decisão é feita pelo arquivo resolvido (caminho físico), e não pela URL, para que
/// variações como "//index.html" ou "/assets/../index.html" também retornem 404.
/// </summary>
public sealed class ArquivosPublicos(IFileProvider interno) : IFileProvider
{
    public IFileInfo GetFileInfo(string subpath)
    {
        var arquivo = interno.GetFileInfo(subpath);
        return EhOIndex(arquivo) ? new NotFoundFileInfo(arquivo.Name) : arquivo;
    }

    public IDirectoryContents GetDirectoryContents(string subpath) => interno.GetDirectoryContents(subpath);

    public IChangeToken Watch(string filter) => interno.Watch(filter);

    private bool EhOIndex(IFileInfo arquivo)
    {
        if (!arquivo.Exists)
        {
            return false;
        }

        // O mesmo arquivo que o endpoint de "/" serve.
        var index = interno.GetFileInfo("index.html");
        if (!index.Exists)
        {
            return false;
        }

        if (arquivo.PhysicalPath is { } caminho && index.PhysicalPath is { } caminhoDoIndex)
        {
            return string.Equals(Path.GetFullPath(caminho), Path.GetFullPath(caminhoDoIndex), StringComparison.OrdinalIgnoreCase);
        }

        // Provedor sem caminho físico (ex.: em memória): compara pelo nome.
        return string.Equals(arquivo.Name, "index.html", StringComparison.OrdinalIgnoreCase);
    }
}
