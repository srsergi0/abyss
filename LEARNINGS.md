# ABYSS — Aprendizajes técnicos

## 1. Plataforma Vela (Xiaomi HyperOS para wearables)

```
Dispositivo: Redmi Watch 5 (SW5)
Pantalla física: 432 × 514 px
designWidth: 466 (en manifest.json)
PPI: 324
RAM: ~256 MB
ROM disponible: ~164 MB
SO: Xiaomi HyperOS (Vela)
```

### APIs de red
- `@system.fetch` funciona **solo con Mi Fitness** conectado al teléfono
- **No tiene WiFi nativo** — el proxy Bluetooth de Mi Fitness intermedia todo
- POST a `openrouter.ai` → `HTTP 204` desde el proxy (bloqueado)
- Solución: servidor proxy local (Bun) + túnel → `next.taptapp.xyz`
- El proxy solo cursa ciertos dominios — `webhook.cool` funciona, `openrouter.ai` no

### Persistencia
- `@system.storage` — almacenamiento clave-valor persistente
- Límite práctico: ~50 keys, ~100KB total
- Usar `JSON.stringify`/`JSON.parse` para objetos complejos

### Hápticos
- `@system.vibrator` — solo `vibrate({mode: 'short'})`
- `start/stop/getSystemDefaultMode` NO soportados

---

## 2. Archivo .ux (Template + Script + Style)

### Template
```html
<template>
  <div class="page">
    <text if="{{condicion}}">visible si true</text>
    <text elif="{{otra}}">alternativa</text>
    <text else>default</text>

    <!-- List rendering -->
    <block for="{{item in lista}}">
      <text>{{item.propiedad}}</text>
    </block>

    <!-- Eventos: solo nombre función o fn(arg) con constantes -->
    <input type="button" onclick="miFuncion" value="OK">
    <input type="button" onclick="miFuncion('arg')" value="OK">

    <!-- ❌ NO funciona: onclick="fn({{variable}})" -->
  </div>
</template>
```

### Script
```javascript
export default {
  data: {
    mensaje: 'Hola',    // estado reactivo
  },

  onInit() {
    // se ejecuta al crear la página
  },

  onReady() {
    // DOM listo, this.$element() disponible
  },

  miFuncion() {
    this.mensaje = 'nuevo valor'
  },
}
```

### Arrow functions en callbacks
```javascript
// ✅ CORRECTO — arrow function preserva this
success: (res) => {
  this.loading = false
}

// ❌ INCORRECTO — function pierde this
success: function(res) {
  this.loading = false  // this no es el componente
}
```

---

## 3. Scroll component

### Regla de oro
> **"Vertical scrolling requires a fixed height"**

El `<scroll>` necesita un height explícito. `flex: 1` NO cuenta como fixed height.

### Layout que funciona
```css
.game-container {
  width: 100%;
  height: 100%;
  flex-direction: column;
}

.header-bar {
  height: 36px;
  flex-shrink: 0;         /* no se comprime */
}

.chat-scroll {
  width: 100%;
  height: 260px;          /* height fijo en px */
  flex-direction: column; /* los hijos se apilan */
}

.actions {
  flex-shrink: 0;         /* no se comprime */
}
```

### scrollTo
```javascript
this.$element('chat').scrollTo({
  top: 99999,      // valor grande = fondo
  left: 0,
  behavior: 'instant'
})
```

### Consideraciones
- Vela's `scroll` necesita `flex-direction: column` para apilar hijos
- El contenido interno usará otro `flex-direction: column`
- Sin height explícito: el scroll no scrollea

---

## 4. Structured Output (JSON Schema)

### DeepSeek v4 flash + OpenRouter
Soporta `response_format` con `json_schema` (strict mode).

```javascript
var SCHEMA = {
  type: 'json_schema',
  json_schema: {
    name: 'abyss_scene',
    strict: true,
    schema: {
      type: 'object',
      properties: {
        chapter:    { type: 'string' },
        visual:     { type: 'array', items: { type: 'string' } },
        narration:  { type: 'string' },
        entity:     { type: 'string' },
        choices: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
            },
            required: ['text'],
            additionalProperties: false,
          },
        },
      },
      required: ['chapter', 'visual', 'narration', 'entity', 'choices'],
      additionalProperties: false,
    },
  },
}
```

### Reglas estrictas
- `strict: true` obligatorio en `json_schema`
- `additionalProperties: false` en cada objeto
- Todos los sub-objetos requieren `required`
- Sin `minLength`/`maxLength` en strings (no soportado)
- Sin `minItems`/`maxItems` en arrays (no soportado)

### Diferencias con `json_object`
| json_object | json_schema |
|-------------|-------------|
| Solo asegura que es JSON | Asegura estructura exacta |
| El modelo decide campos | El schema define campos |
| Campos pueden faltar | `required` garantiza presencia |
| Más propenso a errores | Más fiable |
| 204 en SW5 via proxy | Funciona en servidor |

---

## 5. Sistema de diseño (CSS en Vela)

### Flexbox
- Todos los contenedores son flex por defecto
- `flex-direction: row` por defecto (cambiar a `column`)
- `flex-shrink: 0` para evitar compresión
- `flex: 1` para llenar espacio restante
- `align-items: stretch` por defecto
- `justify-content` para alinear en eje principal

### Texto
- `lines: -1` = sin límite de líneas (default)
- `text-overflow: ellipsis` con `lines: N` para truncar
- `line-height` para espaciado entre líneas
- `text-align: left | center | right`
- `font-weight: normal | bold`

### Animaciones
```css
.loading-dot-text {
  animation-name: pulse;
  animation-duration: 1s;
  animation-iteration-count: infinite;
  animation-timing-function: ease-in-out;
}

@keyframes pulse {
  0%   { opacity: 0.3; }
  50%  { opacity: 1; }
  100% { opacity: 0.3; }
}
```

### Box model
- Vela usa `border-box` (width incluye padding + border)
- Soportado: `px`, `%`, `dp` (desde API Level 3)

---

## 6. Build process

### Comandos
```bash
npm install                    # instalar dependencias
npm run build                  # compilar .rpk
```

### Output
```
.temp_abyss/dist/com.abyss.vela.debug.1.0.0.rpk
```

### Problemas conocidos
- `npm install` a veces corrompe `fswin.node` (módulo nativo de Windows)
  - Síntoma: `fswin.node is not a valid Win32 application`
  - Solución: copiar el archivo desde otro proyecto que ya compile
- Paquete icono: máximo 2-3 KB, 144×144 (recomendación oficial)
- RPK total: ideal < 2 MB

---

## 7. Lecciones de arquitectura

### Proxy server (Bun) vs API directa
| Proxy Server | API Directa |
|-------------|-------------|
| OpenRouter no expone API key | API key visible en el RPK |
| CORS manejado en servidor | CORS del proxy Mi Fitness |
| Logging centralizado | Sin visibilidad |
| Latencia extra (hop) | Respuesta directa |
| Control de rate limiting | Sin control |

### Chat history
- Máximo 5 intercambios (10 mensajes: 5 user + 5 assistant)
- Los mensajes más viejos se descartan para mantener contexto
- Persistencia en `@system.storage` con `JSON.stringify`

### Manejo de errores
- HTTP 204: proxy bloquea la conexión
- "undefined" en template: dato reactivo no asignado
- "Parse error": JSON devuelto no es válido (markdown, texto extra)
- Solución: `replace(/```json/g,'').replace(/```/g,'').trim()`

---

## 8. Recomendaciones finales

1. **Structured output** con JSON schema > json_object para datos predecibles
2. **Scroll** necesita height explícito en píxeles — no confiar en flex para eso
3. **Arrow functions** siempre en callbacks de fetch/storage
4. **Text wrapping**: los `text` en Vela envuelven por defecto con `lines: -1`
5. **Persistencia**: guardar todo el estado (`history + messages + sceneData`)
6. **Icono**: 144×144 PNG comprimido, < 3KB
7. **Historial**: mantener corto (5 intercambios) por RAM limitada del reloj
8. **Proxy**: si OpenRouter directo falla (204), usar servidor intermedio con túnel
