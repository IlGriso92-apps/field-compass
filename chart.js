// The map, drawn with the pen in ink.js. Data: OpenFreeMap vector tiles (OpenMapTiles layout).
import {band} from './ink.js';

// Detail arrives in steps, as if a closer sheet were drawn for each zoom:
// under 7 coasts, borders, cities; 7-11 peaks, towns, highways; 11-14 forests, roads; from 14 streets, buildings, paths.
export function chartStyle(c) {
  const name = ['coalesce', ['get', 'name:latin'], ['get', 'name']], poly = ['==', ['geometry-type'], 'Polygon'];
  const is = (...v) => ['match', ['get', 'class'], v, true, false], all = (...f) => ['all', ...f], z = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s], lin = (...s) => ['interpolate', ['linear'], ['zoom'], ...s];
  const L = (id, type, layer, o) => ({id, type, source: 'osm', 'source-layer': layer, ...o});
  // The pen's band is a fixed width, so strokes keep the same weight at every zoom.
  const pen = (id, layer, kind, o, p) => L(id, 'line', layer, {layout: {'line-join': 'round'}, ...o, paint: {'line-pattern': 'line:' + kind, 'line-width': band(kind), ...p}});
  const wash = (id, layer, tile, o, p) => L(id, 'fill', layer, {...o, paint: {'fill-pattern': 'tile:' + tile, ...p}});
  const text = (o, p) => ({layout: {'text-field': name, 'text-font': [c.font], 'text-max-width': 7, 'text-line-height': 1.05, ...o}, paint: {'text-color': c.ink, 'text-halo-color': c.land, 'text-halo-width': 2, 'text-halo-blur': 1, ...p}});
  const road = (...v) => all(['!', poly], is(...v), ['!=', ['get', 'brunnel'], 'tunnel']);
  const BIG = ['motorway', 'trunk'], MAIN = ['primary', 'secondary'], MINOR = ['tertiary', 'minor'], SMALL = ['service', 'busway', 'raceway'], FOOT = ['path', 'track', 'pedestrian'];
  // A street is two pen lines with blank paper between them. All edges first, then all paper, so crossings open up.
  const street = {big: [BIG, 11.5, [11.5, 3, 14, 7, 18, 28]], main: [MAIN, 12.5, [12.5, 2.4, 14, 5.5, 18, 22]], minor: [MINOR, 14, [14, 3, 16, 7, 18, 16]], small: [SMALL, 15.5, [15.5, 2.6, 18, 9]]};
  const edges = Object.entries(street).reverse().flatMap(([k, [v, from, w]]) => [-1, 1].map(side => pen(k + (side < 0 ? '-left' : '-right'), 'transportation', k === 'big' || k === 'main' ? 'pen' : 'fine', {minzoom: from, filter: road(...v)}, {'line-offset': z(...w.map((n, i) => i % 2 ? side * (n / 2 + 1) : n))})));
  const paper = Object.entries(street).reverse().map(([k, [v, from, w]]) => L(k + '-paper', 'line', 'transportation', {minzoom: from, filter: road(...v), layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': c.paper, 'line-width': z(...w.map((n, i) => i % 2 ? n + .8 : n))}}));
  const ele = ['to-number', ['get', 'ele'], 0], tall = ['interpolate', ['linear'], ele, 300, .7, 2500, .9, 6000, 1.35];
  const kind = ['case', all(['==', ['get', 'class'], 'volcano'], ['>', ele, 1500]), 'volcano', ['>', ele, 4600], 'snow', ['>', ele, 1000], 'peak', 'hill'];
  const summit = all(is('peak', 'volcano'), ['<=', ['get', 'rank'], ['step', ['zoom'], 1, 10, 2, 11.5, 3, 13, 5, 14.5, 99]]);
  const sea = is('ocean', 'lake', 'river', 'dock');
  const layers = [
    {id: 'land', type: 'background', paint: {'background-color': c.land}},
    wash('sand', 'landcover', 'dots', {minzoom: 11, filter: is('sand')}),
    wash('tufts', 'landcover', 'tufts', {minzoom: 13, filter: is('grass', 'wetland', 'farmland')}, {'fill-opacity': .8}),
    wash('park', 'park', 'tufts', {minzoom: 13.5}, {'fill-opacity': .6}),
    wash('copse', 'landcover', 'copse', {minzoom: 8.5, maxzoom: 12, filter: is('wood')}, {'fill-opacity': .8}),
    wash('trees', 'landcover', 'trees', {minzoom: 12, filter: is('wood')}, {'fill-opacity': .9}),
    pen('stream', 'waterway', 'fine', {minzoom: 11, filter: all(['!', is('river')], ['!=', ['get', 'brunnel'], 'tunnel'])}, {'line-opacity': .75}),
    pen('river', 'waterway', 'river', {minzoom: 6, filter: is('river')}),
    L('sea', 'fill', 'water', {filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: {'fill-color': c.water}}),
    wash('waves', 'water', 'waves', {filter: sea}, {'fill-opacity': .6}),
    // Lines echoing the coast, fading out to sea. Wider offsets would show the tile edges at low zoom.
    ...[[3.4, .75, 5.5], [6.3, .45, 7], [10.5, .3, 15]].map(([o, a, from], i) => pen('ripple' + i, 'water', 'ripple', {minzoom: from, filter: sea}, {'line-offset': o, 'line-opacity': a})),
    pen('coast-far', 'water', 'fine', {maxzoom: 5.5, filter: sea}), pen('coast-mid', 'water', 'pen', {minzoom: 5.5, maxzoom: 8, filter: sea}), pen('coast', 'water', 'bold', {minzoom: 8, filter: sea}), pen('pool', 'water', 'fine', {minzoom: 14, filter: ['!', sea]}),
    pen('border', 'boundary', 'border', {filter: all(['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1])}),
    pen('province', 'boundary', 'path', {minzoom: 6, filter: all(['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1])}, {'line-opacity': .6}),
    L('building-paper', 'fill', 'building', {minzoom: 15, paint: {'fill-color': c.paper}}),
    wash('building', 'building', 'hatch', {minzoom: 15.2}, {'fill-opacity': lin(15.2, .3, 16.2, .7)}),
    pen('building-edge', 'building', 'fine', {minzoom: 14.8}, {'line-opacity': lin(14.8, .4, 15.5, 1)}),
    pen('foot', 'transportation', 'path', {minzoom: 12.5, maxzoom: 15.2, filter: all(road('path', 'track'), ['match', ['get', 'subclass'], ['footway', 'steps', 'pedestrian', 'platform', 'corridor'], false, true])}, {'line-opacity': lin(12.5, .5, 14, .9)}),
    pen('foot-near', 'transportation', 'path', {minzoom: 15.2, filter: road(...FOOT)}, {'line-opacity': .85}),
    pen('minor-far', 'transportation', 'fine', {minzoom: 12, maxzoom: 14, filter: road(...MINOR)}, {'line-opacity': lin(12, .4, 13, .85)}),
    pen('small-far', 'transportation', 'fine', {minzoom: 14, maxzoom: 15.5, filter: road(...SMALL)}, {'line-opacity': .6}),
    pen('main-far', 'transportation', 'fine', {minzoom: 9, maxzoom: 12.5, filter: road(...MAIN)}, {'line-opacity': lin(9, .5, 11, 1)}),
    pen('big-far', 'transportation', 'pen', {minzoom: 6.5, maxzoom: 11.5, filter: road(...BIG)}, {'line-opacity': lin(6.5, .5, 9, 1)}),
    ...edges, ...paper,
    pen('rail', 'transportation', 'rail', {minzoom: 11, filter: road('rail', 'transit')}, {'line-opacity': .8}),
    pen('ferry', 'transportation', 'path', {minzoom: 8, filter: is('ferry')}, {'line-opacity': .7}),
    {id: 'accuracy', type: 'fill', source: 'accuracy', paint: {'fill-color': c.ink, 'fill-opacity': .1}},
    {id: 'trail-halo', type: 'line', source: 'trail', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': c.land, 'line-width': 10, 'line-opacity': .8, 'line-blur': 2}},
    {id: 'trail', type: 'line', source: 'trail', layout: {'line-join': 'round'}, paint: {'line-pattern': 'line:trail', 'line-width': band('trail'), 'line-opacity': .9}},
    {id: 'route-halo', type: 'line', source: 'route', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': c.land, 'line-width': 9, 'line-opacity': .85, 'line-blur': 2}},
    {id: 'route', type: 'line', source: 'route', layout: {'line-join': 'round'}, paint: {'line-pattern': 'line:route', 'line-width': band('route')}},
    {id: 'course', type: 'line', source: 'course', layout: {'line-cap': 'round'}, paint: {'line-color': c.mark, 'line-width': 4, 'line-dasharray': [.01, 2.2]}},
    // Names win over sea creatures when space is short.
    {id: 'life', type: 'symbol', source: 'life', layout: {'icon-image': ['get', 'img'], 'icon-size': ['get', 'size'], 'icon-padding': 4}, paint: {'icon-opacity': .92}},
    L('peak', 'symbol', 'mountain_peak', {minzoom: 5, filter: summit, layout: {'icon-image': ['concat', 'art:', kind, ':', ['to-string', ['%', ['round', ele], 3]]], 'icon-size': lin(5, ['*', .5, tall], 8, ['*', .8, tall], 12, ['*', 1.1, tall], 16, ['*', 1.6, tall]), 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-z-order': 'viewport-y'}}),
    L('river-name', 'symbol', 'waterway', text({'symbol-placement': 'line', 'text-size': 15, 'text-letter-spacing': .05}, {'text-halo-color': c.water})),
    L('street-name', 'symbol', 'transportation_name', {minzoom: 14, ...text({'symbol-placement': 'line', 'text-size': z(14, 12.5, 18, 18), 'symbol-spacing': 340, 'text-max-angle': 35})}),
    L('spot', 'symbol', 'poi', {minzoom: 16, filter: ['<=', ['get', 'rank'], ['step', ['zoom'], 5, 17, 14, 18, 60]], ...text({'icon-image': 'art:spot', 'text-size': 13.5, 'text-anchor': 'top', 'text-offset': [0, .45], 'text-optional': true})}),
    L('peak-name', 'symbol', 'mountain_peak', {minzoom: 7, filter: summit, ...text({'text-size': lin(7, 13, 14, 16), 'text-anchor': 'top', 'text-offset': [0, 1.5], 'text-field': ['step', ['zoom'], name, 9.5, ['concat', name, ['case', ['has', 'ele'], ['concat', '\n', ['to-string', ['get', 'ele']], ' m'], '']]]})}),
    L('water-name', 'symbol', 'water_name', {filter: ['==', ['geometry-type'], 'Point'], ...text({'text-size': ['match', ['get', 'class'], 'ocean', 27, 'sea', 24, 'lake', 16, 18], 'text-letter-spacing': .12}, {'text-halo-color': c.water})}),
    L('hamlet', 'symbol', 'place', {minzoom: 12.5, filter: is('hamlet', 'suburb', 'quarter', 'neighbourhood', 'isolated_dwelling', 'island'), ...text({'text-size': 17})}),
    L('village', 'symbol', 'place', {minzoom: 10, maxzoom: 16, filter: is('village'), ...text({'icon-image': ['step', ['zoom'], 'art:town:1', 13.5, ''], 'icon-size': .8, 'text-size': 15, 'text-anchor': 'top', 'text-offset': [0, .7]})}),
    L('town', 'symbol', 'place', {minzoom: 6.5, maxzoom: 16, filter: is('town'), ...text({'icon-image': ['step', ['zoom'], 'art:town', 13, ''], 'text-size': z(7, 15, 14, 24), 'text-anchor': 'top', 'text-offset': [0, .6]})}),
    L('city', 'symbol', 'place', {minzoom: 4, maxzoom: 15, filter: is('city'), ...text({'icon-image': ['step', ['zoom'], 'art:city', 12.5, ''], 'icon-size': lin(4, .55, 9, 1), 'text-size': z(4, 15, 13, 32), 'text-anchor': 'top', 'text-offset': [0, .7]})}),
    L('country', 'symbol', 'place', {maxzoom: 7.5, filter: is('country'), ...text({'text-size': z(1, 14, 7, 38), 'text-letter-spacing': .18, 'text-transform': 'uppercase'})}),
  ];
  const empty = {type: 'geojson', data: {type: 'FeatureCollection', features: []}};
  return {version: 8, sources: {osm: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'}, accuracy: empty, trail: empty, course: empty, route: empty, life: empty}, layers};
}
