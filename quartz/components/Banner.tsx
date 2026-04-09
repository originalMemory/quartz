import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"

export interface BannerOptions {
  height?: string
  objectFit?: "cover" | "contain" | "fill" | "scale-down" | "none"
}

const defaultOptions: BannerOptions = {
  height: "300px",
  objectFit: "cover",
}

export default ((userOpts?: BannerOptions) => {
  const opts = { ...defaultOptions, ...userOpts }
  
  const Banner: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
    const banner = fileData.frontmatter?.banner
    
    if (!banner) {
      return null
    }
    
    return (
      <div class="banner-container">
        <img 
          src={banner} 
          alt="Banner" 
          class="banner-image"
          style={`height: ${opts.height}; object-fit: ${opts.objectFit};`}
        />
      </div>
    )
  }

  Banner.css = `
  .banner-container {
    width: 100%;
    margin: 0 0 2rem 0;
    overflow: hidden;
  }

  .banner-image {
    width: 100%;
    display: block;
    border-radius: 8px;
  }
  `

  return Banner
}) satisfies QuartzComponentConstructor<BannerOptions> 