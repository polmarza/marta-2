# My Money App Marta

Antes de construir ninguna pantalla, prepara el backend de "My money".

1. Activa Lovable Cloud en este proyecto.

2. Acceso: registro e inicio de sesión con email y contraseña, usando la autenticación de Lovable Cloud. Sin login social. Sin crear tabla de perfiles.

3. Base de datos: crea una única tabla "entries" con estas columnas:

- id: uuid, clave primaria, por defecto gen_random_uuid()

- user_id: uuid, no nulo, referencia a auth.users(id) con borrado en cascada, por defecto auth.uid()

- amount: numeric(12,2), no nulo, con restricción amount > 0

- entry_date: date, no nulo, por defecto current_date

- type: text, no nulo, solo admite 'gasto', 'ingreso' o 'suscripcion' (restricción CHECK)

- category: text, no nulo, solo admite 'software', 'impuestos', 'vivienda', 'vida_diaria' o 'clientes' (restricción CHECK)

- note: text, opcional, máximo 280 caracteres (restricción CHECK)

- created_at: timestamptz, por defecto now()

- updated_at: timestamptz, por defecto now(), actualizado en cada UPDATE con un trigger

Crea un índice sobre (user_id, entry_date).

4. Permisos: activa Row Level Security en "entries" y crea cuatro políticas para el rol authenticated, todas basadas en auth.uid() = user_id: SELECT y DELETE con USING; INSERT con WITH CHECK; UPDATE con USING y WITH CHECK. No crees ninguna política para usuarios anónimos. Cada usuario debe ver, crear, editar y borrar solo sus propios apuntes.

5. No guardes ni pidas datos bancarios en ninguna columna ni tabla. No crees más tablas ni columnas de las indicadas.

6. No construyas todavía la interfaz. Cuando termines, responde con el resumen de la tabla, las restricciones, las cuatro políticas y cómo has comprobado que un usuario no puede leer los apuntes de otro. Luego espera mis instrucciones.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://my-money-app-marta.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/86007639-7ace-4a2b-93f2-c7cceb5510fb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
