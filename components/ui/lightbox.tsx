"use client";

// Library-agnostic lightbox wrapper.
//
// The rest of the app should import ONLY from this file and use the
// `LightboxSlide` / `LightboxProps` contract below — never import
// `yet-another-react-lightbox` directly. To switch to a different lightbox
// library later, re-implement this component against the same props and the
// callers won't need to change.

import YARLightbox from "yet-another-react-lightbox";
import Captions from "yet-another-react-lightbox/plugins/captions";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/captions.css";
import "yet-another-react-lightbox/plugins/counter.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";

export type LightboxSlide = {
  src: string;
  /** Optional caption shown over the image. */
  caption?: string;
};

export type LightboxProps = {
  slides: LightboxSlide[];
  /** Whether the lightbox is open. */
  open: boolean;
  /** Index of the slide to show while open. */
  index: number;
  /** Called when the user dismisses the lightbox. */
  onClose: () => void;
  /** Show a thumbnail strip. Defaults to true when there is more than one slide. */
  thumbnails?: boolean;
  /** Wrap around from the last slide to the first. Defaults to false. */
  loop?: boolean;
};

export function Lightbox({
  slides,
  open,
  index,
  onClose,
  thumbnails,
  loop = false,
}: LightboxProps) {
  const showThumbnails = thumbnails ?? slides.length > 1;

  const plugins = [Zoom, Captions, Counter, Fullscreen];
  if (showThumbnails) plugins.push(Thumbnails);

  return (
    <YARLightbox
      open={open}
      index={index}
      close={onClose}
      slides={slides.map((s) => ({ src: s.src, title: s.caption }))}
      plugins={plugins}
      carousel={{ finite: !loop }}
    />
  );
}
