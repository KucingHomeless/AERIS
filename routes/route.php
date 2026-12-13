
<?php

class Router
{
    // Menyimpan seluruh daftar route
    private array $routes = [];

    // Mendaftarkan route GET
    public function get(string $path, callable $callback): void
    {
        $this->routes['GET'][$path] = $callback;
    }

    // Mendaftarkan route POST
    public function post(string $path, callable $callback): void
    {
        $this->routes['POST'][$path] = $callback;
    }

    // Menjalankan route sesuai permintaan
    public function dispatch(string $uri, string $method): void
    {
        $uri = '/' . trim($uri, '/');

        if ($uri === '//') {
            $uri = '/';
        }

        // Memeriksa apakah route tersedia
        if (isset($this->routes[$method][$uri])) {

            $callback = $this->routes[$method][$uri];

            call_user_func($callback);

            return;
        }

        // Jika route tidak ditemukan
        http_response_code(404);

        echo "404 - Halaman tidak ditemukan";
    }
}
