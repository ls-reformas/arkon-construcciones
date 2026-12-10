# ARKON Construcciones · Web + panel de gestión

- **Web pública:** `index.html`. Los servicios se cargan desde la base de datos y los formularios guardan las solicitudes (con fotos).
- **Panel privado:** `admin.html`. Login real, solicitudes con estado y notas, candidaturas de profesionales y activación de servicios.
- **Aviso por email:** cada formulario enviado llega a **lsreformasinfo@gmail.com**.

Servicios que se usan:
- **GitHub Pages** publica la web.
- **Supabase** guarda la base de datos, las fotos y tu usuario del panel.
- **Resend** envía los emails de aviso.

Los tres tienen plan gratuito.

---

## Parte 1 · Supabase (base de datos)

1. Entra en https://supabase.com y pulsa **Start your project**. Regístrate y pulsa **New project**.
   - **Name:** `arkon`
   - **Database Password:** inventa una y guárdala.
   - **Region:** *Central EU (Frankfurt)* o *West EU (Ireland)*.
   - Pulsa **Create new project** y espera un par de minutos.
2. En el menú de la izquierda, ve a **SQL Editor** y pulsa **New query**. Abre el archivo `supabase/arkon.sql`, copia todo su contenido, pégalo y pulsa **Run**. Debe salir *Success*.
3. Ve a **Authentication → Sign In / Providers** y desactiva **Allow new users to sign up**. Guarda. Así nadie más puede crearse una cuenta.
4. Ve a **Authentication → Users → Add user → Create new user**.
   - **Email:** `lsreformasinfo@gmail.com`
   - **Password:** la contraseña con la que entrarás al panel.
   - Marca **Auto Confirm User** y pulsa **Create user**.
5. Ve a **Authentication → URL Configuration**.
   - **Site URL:** `https://ls-reformas.github.io/arkon-construcciones/`
   - En **Redirect URLs**, pulsa **Add URL** y añade `https://ls-reformas.github.io/arkon-construcciones/admin.html`.
   - Guarda. Esto hace que funcione «He olvidado mi contraseña».
6. Pulsa el botón **Connect** de arriba, o ve a **Project Settings → API Keys**, y copia dos datos:
   - **Project URL**, del tipo `https://xxxxxxxx.supabase.co`.
   - **Publishable key**, que empieza por `sb_publishable_`. Si solo ves la *anon public*, que empieza por `eyJ`, sirve igual.
   - ⚠️ No copies nunca la clave **secret** ni la **service_role**.
7. Abre `config.js` con el Bloc de notas y pega esos dos datos donde pone `PEGA_AQUI…`. Mantén las comillas. Guarda.

## Parte 2 · Resend (emails de aviso)

8. Entra en https://resend.com y regístrate **con lsreformasinfo@gmail.com**. Tiene que ser ese correo: mientras no conectes un dominio propio, Resend solo envía a la dirección de la cuenta.
9. Ve a **API Keys → Create API Key**. Ponle de nombre `arkon-web` y como permiso **Sending access**. Pulsa **Add** y copia la clave, que empieza por `re_`. Solo se muestra una vez.
10. Vuelve a Supabase: **SQL Editor → New query**. Pega esta línea con tu clave dentro de las comillas y pulsa **Run**:
    ```sql
    select vault.create_secret('re_PEGA_AQUI_TU_CLAVE', 'resend_api_key');
    ```
    La clave queda guardada cifrada dentro de Supabase. No va en la web.

## Parte 3 · Subir a GitHub

11. Abre el repositorio `ls-reformas/arkon-construcciones` y pulsa **Add file → Upload files**.
12. Arrastra **todo** lo que hay dentro de la carpeta del ZIP descomprimido: `index.html`, `admin.html`, `config.js` (ya rellenado) y las carpetas `img`, `js`, `vendor` y `supabase`. Si GitHub avisa de que `index.html` ya existe, se reemplaza. Pulsa **Commit changes**.
13. Espera uno o dos minutos para que se actualice la web.

## Parte 4 · Probar

14. Abre https://ls-reformas.github.io/arkon-construcciones/, rellena el formulario de Contacto con datos de prueba y una foto, y envíalo.
15. Te debe llegar un email a lsreformasinfo@gmail.com. **Mira en Spam la primera vez** y márcalo como «No es spam».
16. Abre https://ls-reformas.github.io/arkon-construcciones/admin.html, entra con el email y la contraseña del paso 4 y verás la solicitud con su foto. Bórrala con **Eliminar** al terminar la prueba.

---

## Problemas frecuentes

| Qué pasa | Solución |
|---|---|
| «El formulario todavía no está conectado» | `config.js` sigue con `PEGA_AQUI`. Rellénalo (paso 7) y súbelo otra vez. |
| «No hemos podido enviar el formulario» | El SQL no se ejecutó completo (repite el paso 2; se puede ejecutar más de una vez) o la clave de `config.js` está mal copiada. |
| El formulario se guarda pero no llega el email | Revisa Spam. Comprueba que la cuenta de Resend es de lsreformasinfo@gmail.com y repite el paso 10. |
| «Esta cuenta no tiene permiso para entrar al panel» | Has entrado con un email distinto a lsreformasinfo@gmail.com. Para dar acceso a otra persona, crea su usuario (paso 4) y ejecuta en SQL: `insert into admins (email) values ('su@email.com');` |
| «Email o contraseña incorrectos» | Usa «He olvidado mi contraseña» o cámbiala en Supabase → Authentication → Users. |
| La web dejó de cargar los servicios tras semanas sin visitas | El plan gratis de Supabase pausa proyectos inactivos. Entra en supabase.com y pulsa **Restore project**. |

## Cambios habituales

- **Cambiar el email que recibe los avisos:** en SQL, ejecuta `update ajustes set valor = 'otro@email.com' where clave = 'email_avisos';`. Si no es el correo de tu cuenta de Resend, antes tendrás que verificar un dominio en Resend.
- **Activar un servicio nuevo:** desde el panel, pestaña **Servicios**.
- **Textos, fotos y datos de contacto de la web:** se editan en `index.html`.
