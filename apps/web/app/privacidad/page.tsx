import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CONTACT_EMAIL,
  LegalDocument,
  LegalSection,
  LegalSubtitle,
  legalLinkClass,
} from '../../src/components/legal-document';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description:
    'Cómo trata Akari tus datos: almacenamiento local cifrado, cuenta opcional y sincronización con Supabase.',
};

const LAST_UPDATED = '10 de diciembre de 2026';

export default function PrivacyPage() {
  return (
    <LegalDocument title="Política de privacidad" updatedAt={LAST_UPDATED}>
      <p>
        Akari es una aplicación de finanzas personales y gastos compartidos. Está diseñada para
        funcionar <strong className="text-text-primary">en tu dispositivo</strong>: tus datos se
        guardan primero en el navegador y solo se envían a la nube si tú activas una cuenta y la
        sincronización.
      </p>

      <LegalSection title="1. Responsable del tratamiento">
        <p>
          El responsable es el desarrollador de Akari. Puedes contactar por correo en{' '}
          <a className={legalLinkClass} href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>{' '}
          para cualquier cuestión de privacidad o para ejercer tus derechos.
        </p>
      </LegalSection>

      <LegalSection title="2. Qué datos trata Akari">
        <LegalSubtitle>2.1. Datos que se quedan en tu dispositivo</LegalSubtitle>
        <p>
          Cuentas, movimientos, recurrencias, planes de cuotas, presupuestos, grupos, gastos
          compartidos, transferencias y ajustes se guardan en el almacenamiento local del navegador o
          de la app (IndexedDB). Ese espacio se cifra en reposo con AES-256-GCM y una clave de
          dispositivo que no se puede exportar.
        </p>
        <p>
          Estos datos <strong className="text-text-primary">no se envían a ningún servidor</strong>{' '}
          mientras no inicies sesión y actives la sincronización.
        </p>

        <LegalSubtitle>2.2. Datos de cuenta (opcionales)</LegalSubtitle>
        <p>Puedes usar Akari sin cuenta. Si decides crear una para sincronizar entre dispositivos:</p>
        <ul>
          <li>
            <strong className="text-text-primary">Correo electrónico y contraseña</strong>, gestionados
            por Supabase Auth. La contraseña se almacena cifrada con hash en el servidor; Akari nunca la
            recibe en claro.
          </li>
          <li>
            <strong className="text-text-primary">Si eliges continuar con Google</strong>: nombre,
            dirección de correo y foto de perfil que Google comparte con la app a través de OAuth.
          </li>
          <li>
            <strong className="text-text-primary">Perfil de Akari</strong>: nombre visible, divisa
            principal y día de ingreso, que tú eliges.
          </li>
        </ul>

        <LegalSubtitle>2.3. Datos financieros sincronizados</LegalSubtitle>
        <p>
          Si activas la sincronización, tus datos financieros (cuentas, movimientos, presupuestos,
          grupos y transferencias) se copian a una base de datos de Supabase asociada a tu usuario. Se
          transmiten por TLS y Supabase los cifra en reposo, pero{' '}
          <strong className="text-text-primary">no hay cifrado de extremo a extremo</strong>: el
          contenido es legible para quien administra el proyecto de Supabase. Cada usuario solo puede
          acceder a sus propias filas mediante reglas de seguridad a nivel de fila (RLS).
        </p>

        <LegalSubtitle>2.4. Importación de extractos y códigos QR</LegalSubtitle>
        <p>
          Los archivos CSV o Excel de movimientos bancarios se procesan{' '}
          <strong className="text-text-primary">en tu dispositivo</strong>. No se suben a ningún
          servicio ni se usan para otra finalidad. La cámara solo se usa para leer códigos QR cuando tú
          lo pides; las imágenes no se almacenan ni se envían.
        </p>

        <LegalSubtitle>2.5. Copias de seguridad</LegalSubtitle>
        <p>
          Puedes exportar una copia de tus datos. El archivo se cifra con la contraseña que elijas y se
          guarda donde tú decidas. Si pierdes esa contraseña, la copia no se puede recuperar. Akari no
          recibe ni almacena esas copias.
        </p>
      </LegalSection>

      <LegalSection title="3. Para qué se usan los datos">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-ui-12 text-text-secondary">
            <thead>
              <tr className="border-b border-border-subtle">
                <th className="py-2 pr-4 text-ui-11-strong uppercase tracking-wide text-text-tertiary">
                  Finalidad
                </th>
                <th className="py-2 pr-4 text-ui-11-strong uppercase tracking-wide text-text-tertiary">
                  Datos
                </th>
                <th className="py-2 text-ui-11-strong uppercase tracking-wide text-text-tertiary">
                  Base legal
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border-subtle align-top">
                <td className="py-3 pr-4">Prestar el servicio: registrar y mostrar tus finanzas</td>
                <td className="py-3 pr-4">
                  Datos locales y, si sincronizas, datos financieros y de perfil
                </td>
                <td className="py-3">Ejecución del contrato (art. 6.1.b RGPD)</td>
              </tr>
              <tr className="border-b border-border-subtle align-top">
                <td className="py-3 pr-4">Crear y mantener tu cuenta y sincronizar dispositivos</td>
                <td className="py-3 pr-4">Correo, credenciales e identificador de usuario</td>
                <td className="py-3">Ejecución del contrato (art. 6.1.b RGPD)</td>
              </tr>
              <tr className="border-b border-border-subtle align-top">
                <td className="py-3 pr-4">Seguridad y soporte</td>
                <td className="py-3 pr-4">Datos estrictamente necesarios para atender la incidencia</td>
                <td className="py-3">Interés legítimo (art. 6.1.f RGPD)</td>
              </tr>
              <tr className="align-top">
                <td className="py-3 pr-4">Cumplir obligaciones legales</td>
                <td className="py-3 pr-4">Los datos que exija la ley</td>
                <td className="py-3">Obligación legal (art. 6.1.c RGPD)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Akari{' '}
          <strong className="text-text-primary">
            no usa tus datos para publicidad, perfilado comercial ni venta a terceros
          </strong>
          . No incluye analítica, rastreadores publicitarios ni SDKs de terceros con fines de
          marketing.
        </p>
      </LegalSection>

      <LegalSection title="4. Con quién se comparten">
        <p>
          No se venden ni se ceden datos personales. Solo se usan proveedores necesarios para el
          servicio, que actúan como encargados del tratamiento:
        </p>
        <ul>
          <li>
            <strong className="text-text-primary">Supabase</strong> (base de datos y autenticación),
            solo si activas una cuenta.
          </li>
          <li>
            <strong className="text-text-primary">Vercel</strong> (alojamiento de la aplicación web).
          </li>
          <li>
            <strong className="text-text-primary">Google</strong>, si eliges iniciar sesión con Google,
            y <strong className="text-text-primary">Google Play</strong> como plataforma de
            distribución.
          </li>
        </ul>
        <p>
          Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo. En ese
          caso se aplican las garantías del RGPD, como las cláusulas contractuales tipo de la Comisión
          Europea.
        </p>
      </LegalSection>

      <LegalSection title="5. Cuánto tiempo se conservan">
        <ul>
          <li>
            <strong className="text-text-primary">Datos locales</strong>: hasta que los borras desde la
            app o desinstalas. Puedes borrarlos en Ajustes.
          </li>
          <li>
            <strong className="text-text-primary">Datos en la nube</strong>: mientras mantengas tu
            cuenta. Si solicitas la eliminación, se borran de la base de datos y de las copias de
            seguridad en los plazos técnicos habituales.
          </li>
          <li>
            <strong className="text-text-primary">Copias exportadas</strong>: las conservas tú; Akari no
            tiene acceso a ellas.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Eliminación de la cuenta y de los datos">
        <p>
          Puedes eliminar los datos locales en cualquier momento desde{' '}
          <strong className="text-text-primary">Ajustes → Datos y copia</strong>. Para eliminar tu
          cuenta y los datos sincronizados, escribe a{' '}
          <a className={legalLinkClass} href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>{' '}
          desde el correo de la cuenta y se eliminarán en un plazo máximo de 30 días. También puedes
          consultar la página de{' '}
          <Link href="/eliminar-cuenta" className={legalLinkClass}>
            eliminación de cuenta
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="7. Tus derechos">
        <p>
          Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y
          portabilidad escribiendo a{' '}
          <a className={legalLinkClass} href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          . También puedes presentar una reclamación ante la Agencia Española de Protección de Datos (
          <a className={legalLinkClass} href="https://www.aepd.es" target="_blank" rel="noreferrer">
            aepd.es
          </a>
          ) o la autoridad de control de tu país.
        </p>
      </LegalSection>

      <LegalSection title="8. Seguridad">
        <p>
          Akari aplica cifrado local AES-256-GCM, transmisión por HTTPS/TLS y reglas de acceso por
          usuario en la nube. Ningún sistema es infalible: si detectas un incidente, contacta de
          inmediato por correo.
        </p>
      </LegalSection>

      <LegalSection title="9. Menores">
        <p>
          Akari es una herramienta de finanzas personales dirigida a personas adultas y no está
          diseñada para menores de 18 años. No se recogen conscientemente datos de menores.
        </p>
      </LegalSection>

      <LegalSection title="10. Servicios financieros">
        <p>
          Akari es una herramienta de registro y organización de finanzas personales. No es una entidad
          financiera, no presta servicios de pago, no concede créditos y no se conecta a tus cuentas
          bancarias. Los datos bancarios solo llegan a la app si tú importas un archivo.
        </p>
      </LegalSection>

      <LegalSection title="11. Cambios en esta política">
        <p>
          Si cambia el tratamiento de datos, se actualizará esta página y la fecha de «última
          actualización». Los cambios sustanciales se comunicarán dentro de la app.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
