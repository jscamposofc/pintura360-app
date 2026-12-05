type Props = {
  /** Ficheiro em /public/videos, sem extensão (ex.: "pintura360-video1"). */
  nome: string;
  titulo: string;
  duracao: string;
  descricao?: string;
  id?: string;
};

// Vídeo explicativo (motion graphics com narração). Só carrega quando o utilizador carrega em play.
export default function VideoExplicativo({ nome, titulo, duracao, descricao, id }: Props) {
  return (
    <figure className="video-explicativo" id={id}>
      <div className="video-explicativo-frame">
        <video
          controls
          playsInline
          preload="none"
          poster={`/videos/${nome}-poster.jpg`}
          aria-label={titulo}
        >
          <source src={`/videos/${nome}.mp4`} type="video/mp4" />
          O seu navegador não suporta vídeo.
        </video>
      </div>
      <figcaption>
        <strong>{titulo}</strong>
        <span className="video-explicativo-dur">▶ {duracao}</span>
        {descricao && <span className="muted">{descricao}</span>}
      </figcaption>
    </figure>
  );
}
