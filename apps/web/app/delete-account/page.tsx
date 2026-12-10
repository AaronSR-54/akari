import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CONTACT_EMAIL,
  LegalDocument,
  LegalSection,
  legalLinkClass,
} from '../../src/components/legal-document';

export const metadata: Metadata = {
  title: 'Eliminación de cuenta',
  description:
    'Cómo eliminar tu cuenta de Akari, los datos locales y los datos sincronizados, y qué se conserva.',
};

const LAST_UPDATED = '10 de diciembre de 2026';
const DELETION_DAYS = 30;

export default function AccountDeletionPage() {
  return (
    <LegalDocument title="Eliminación de cuenta y datos" updatedAt={LAST_UPDATED}>
      <p>
        Esta página explica cómo eliminar tu cuenta de <strong className="text-text-primary">Akari</strong>{' '}
        y los datos asociados, tanto si usas la app sin cuenta como si has activado la sincronización
        con Supabase.
      </p>

      <LegalSection title="1. Datos que se eliminan">
        <p>
          Al eliminar la cuenta se borran de forma permanente los datos vinculados a ella en la nube:
        </p>
        <ul>
          <li>
            <strong className="text-text-primary">Cuenta de usuario</strong>: correo electrónico,
            credenciales y metadatos de autenticación.
          </li>
          <li>
            <strong className="text-text-primary">Perfil</strong>: nombre visible, divisa principal y día
            de ingreso.
          </li>
          <li>
            <strong className="text-text-primary">Datos financieros</strong>: cuentas, movimientos,
            recurrencias, planes de cuotas, presupuestos, categorías, grupos, gastos compartidos y
            transferencias.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="2. Datos que no se eliminan desde la cuenta">
        <ul>
          <li>
            <strong className="text-text-primary">Datos locales del dispositivo</strong>: si alguna vez
            usaste Akari sin sincronizar, esos datos nunca llegaron a la nube. Se borran desde la app o
            al desinstalarla (ver paso 3).
          </li>
          <li>
            <strong className="text-text-primary">Copias de seguridad exportadas</strong>: los archivos
            que hayas descargado los conservas tú. Akari no tiene acceso a ellos ni puede borrarlos.
          </li>
          <li>
            <strong className="text-text-primary">Copias técnicas de seguridad</strong>: los datos pueden
            permanecer en copias de seguridad cifradas del proveedor hasta un máximo de{' '}
            {DELETION_DAYS} días desde la eliminación, tras lo cual se sobrescriben.
          </li>
        </ul>
        <p>
          Akari no conserva datos para publicidad ni para perfilado. No hay obligaciones legales que
          exijan mantener tus datos financieros.
        </p>
      </LegalSection>

      <LegalSection title="3. Eliminar los datos locales">
        <ol className="list-decimal pl-5">
          <li>Abre Akari.</li>
          <li>Entra en Ajustes.</li>
          <li>
            Ve a <strong className="text-text-primary">Datos y copia</strong> y usa la opción de borrado
            de datos.
          </li>
          <li>
            También puedes desinstalar la app o borrar los datos del sitio desde el navegador.
          </li>
        </ol>
      </LegalSection>

      <LegalSection title="4. Eliminar la cuenta y los datos en la nube">
        <ol className="list-decimal pl-5">
          <li>
            Envía un correo a{' '}
            <a
              className={legalLinkClass}
              href={`mailto:${CONTACT_EMAIL}?subject=Eliminar%20mi%20cuenta%20de%20Akari`}
            >
              {CONTACT_EMAIL}
            </a>{' '}
            desde la dirección con la que creaste la cuenta.
          </li>
          <li>Pon en el asunto «Eliminar mi cuenta de Akari».</li>
          <li>No hace falta que expliques el motivo.</li>
        </ol>
      </LegalSection>

      <LegalSection title="5. Plazos">
        <p>
          La solicitud se atiende en un plazo máximo de <strong className="text-text-primary">{DELETION_DAYS} días</strong>.
          La cuenta se desactiva y los datos se eliminan de la base de datos principal; después se
          purgan de las copias técnicas en el plazo indicado en el punto 2. Recibirás confirmación por
          correo cuando el proceso termine.
        </p>
      </LegalSection>

      <LegalSection title="6. Antes de eliminar">
        <p>
          La eliminación es irreversible. Si quieres conservar tus datos, exporta antes una copia desde{' '}
          <strong className="text-text-primary">Ajustes → Datos y copia</strong>. Esa copia queda
          cifrada con la contraseña que elijas.
        </p>
      </LegalSection>

      <LegalSection title="7. Más información">
        <p>
          Consulta la{' '}
          <Link href="/privacy" className={legalLinkClass}>
            política de privacidad
          </Link>{' '}
          para saber qué datos trata Akari, con qué finalidad y durante cuánto tiempo.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
