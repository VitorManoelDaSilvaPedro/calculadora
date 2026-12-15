var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

// Serve o front React (build do Vite em wwwroot): "/" entrega o index.html
// e os demais arquivos estáticos (assets, favicon, robots.txt) são servidos diretamente.
app.UseDefaultFiles();
app.UseStaticFiles();

app.Run();

public partial class Program;
