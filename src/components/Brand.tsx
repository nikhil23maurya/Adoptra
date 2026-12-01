import {brand} from '../brand.ts';

export function Brand(){
  return <span className="brand" role="img" aria-label={brand.wordmark}>
    <img className="brand-image" src="/brand/adoptra-logo.png" alt="" aria-hidden="true" width="1186" height="268"/>
    <img className="brand-image brand-inverse" src="/brand/adoptra-logo-inverse.png" alt="" aria-hidden="true" width="1186" height="268"/>
  </span>;
}
