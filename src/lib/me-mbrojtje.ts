import {
  formatoGabiminSupabaseNgaMesazhi,
  MESAZH_I_PAPRITUR,
  regjistroGabiminSupabaseDev,
} from '@/lib/supabase-errors';

type Mbrojtja = {
  onGabim: (mesazhi: string) => void;
  onFund?: () => void;
};

/** Kap edhe gabimet e papritura, që ekrani të mos mbetet në ngarkim dhe butoni të mos mbetet i mbyllur. */
export async function meMbrojtje(veprimi: () => Promise<void>, { onGabim, onFund }: Mbrojtja): Promise<void> {
  try {
    await veprimi();
  } catch (error) {
    regjistroGabiminSupabaseDev('meMbrojtje', error);
    onGabim(
      error instanceof Error ? formatoGabiminSupabaseNgaMesazhi(error.message) : MESAZH_I_PAPRITUR
    );
  } finally {
    onFund?.();
  }
}
