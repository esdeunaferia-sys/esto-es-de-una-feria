import type { ReactNode } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from 'react-native';

// Piezas del formulario del administrador, todas con el mismo estilo.

// Título de un campo, con una ayuda opcional abajo en gris.
export function Etiqueta({ texto, ayuda }: { texto: string; ayuda?: string }) {
  return (
    <View style={styles.etiquetaCaja}>
      <Text style={styles.etiqueta}>{texto}</Text>
      {ayuda && <Text style={styles.ayuda}>{ayuda}</Text>}
    </View>
  );
}

// Casillero de texto con su título.
export function Campo({
  etiqueta,
  ayuda,
  ...props
}: { etiqueta: string; ayuda?: string } & TextInputProps) {
  return (
    <View style={styles.campo}>
      <Etiqueta texto={etiqueta} ayuda={ayuda} />
      <TextInput style={[styles.input, props.multiline && styles.inputLargo]} placeholderTextColor="#A0AEC0" {...props} />
    </View>
  );
}

type Opcion = { valor: string; etiqueta: string };

// Chips para elegir varias opciones (ej: días). Tocar una la prende o la apaga.
export function ChipsVarios({
  opciones,
  elegidos,
  onCambiar,
}: {
  opciones: Opcion[];
  elegidos: string[];
  onCambiar: (nuevos: string[]) => void;
}) {
  return (
    <View style={styles.chips}>
      {opciones.map(({ valor, etiqueta }) => (
        <Chip
          key={valor}
          etiqueta={etiqueta}
          marcado={elegidos.includes(valor)}
          onPress={() =>
            onCambiar(elegidos.includes(valor) ? elegidos.filter((v) => v !== valor) : [...elegidos, valor])
          }
        />
      ))}
    </View>
  );
}

// Chips para elegir UNA opción (ej: tamaño). Si `sePuedeVaciar`, tocar la
// elegida la desmarca (queda sin valor).
export function ChipsUno({
  opciones,
  elegido,
  onCambiar,
  sePuedeVaciar = false,
}: {
  opciones: Opcion[];
  elegido: string | null;
  onCambiar: (nuevo: string | null) => void;
  sePuedeVaciar?: boolean;
}) {
  return (
    <View style={styles.chips}>
      {opciones.map(({ valor, etiqueta }) => (
        <Chip
          key={valor}
          etiqueta={etiqueta}
          marcado={elegido === valor}
          redondo
          onPress={() => {
            if (elegido !== valor) onCambiar(valor);
            else if (sePuedeVaciar) onCambiar(null);
          }}
        />
      ))}
    </View>
  );
}

function Chip({
  etiqueta,
  marcado,
  redondo = false,
  onPress,
}: {
  etiqueta: string;
  marcado: boolean;
  redondo?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.chip, marcado && styles.chipMarcado]}
      onPress={onPress}
      accessibilityRole={redondo ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: marcado }}
    >
      <Text style={[styles.chipTexto, marcado && styles.chipTextoMarcado]}>{etiqueta}</Text>
    </TouchableOpacity>
  );
}

// Interruptor de sí/no con título y explicación.
export function Interruptor({
  etiqueta,
  ayuda,
  valor,
  onCambiar,
}: {
  etiqueta: string;
  ayuda?: string;
  valor: boolean;
  onCambiar: (nuevo: boolean) => void;
}) {
  return (
    <View style={styles.interruptor}>
      <View style={styles.interruptorTextos}>
        <Etiqueta texto={etiqueta} ayuda={ayuda} />
      </View>
      <Switch
        value={valor}
        onValueChange={onCambiar}
        trackColor={{ false: '#CBD5E0', true: '#3182CE' }}
        thumbColor="#FFFFFF"
        {...{ activeThumbColor: '#FFFFFF' }} // en la web, que no quede verde
      />
    </View>
  );
}

// Tarjeta blanca que agrupa campos, con un título.
export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={styles.seccion}>
      <Text style={styles.seccionTitulo}>{titulo}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    gap: 14,
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.06)',
  },
  seccionTitulo: { fontSize: 17, fontWeight: 'bold', color: '#2D3748' },
  campo: { gap: 6 },
  etiquetaCaja: { gap: 2, marginBottom: 2 },
  etiqueta: { fontSize: 14, fontWeight: '600', color: '#4A5568' },
  ayuda: { fontSize: 12, color: '#718096' },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#2D3748',
    backgroundColor: '#FFFFFF',
  },
  inputLargo: { minHeight: 70, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
  chipMarcado: { backgroundColor: '#3182CE' },
  chipTexto: { fontSize: 13, color: '#4A5568', fontWeight: '500' },
  chipTextoMarcado: { color: '#FFFFFF', fontWeight: '600' },
  interruptor: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  interruptorTextos: { flex: 1 },
});
