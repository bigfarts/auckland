"""Original stock and fixtures for five orthographic shelf layers.

The product families and shelf sections are illustrative. Layout references
include the black fruit coolers and light wood islands at Naturally Organic,
Glen Innes, and pharmacy shelving with contrasting shelf-edge strips. All geometry
is in centimetres in the same space as the domestic room light bakes.
"""
from math import cos, sin, pi
from random import Random


def shop_scenes(component, panel, barrel, rod, room):
    rng = Random(807722)
    u = rng.uniform
    choose = rng.choice
    paper = 'f8f2d9'
    porcelain = 'ecedef'
    silver = 'a7aeb6'
    anthracite = '313438'
    black = '181d1f'
    brass = 'd09845'
    leaf = '5f832d'
    lemon = 'ebc72d'
    vermilion = 'd74e2d'
    ocean = '276493'
    dairy = ['b92f23', 'd6712b', '276844', '624427', '45708e', '209590', '99639e', lemon]
    chemist = ['047c7d', '364694', '67aa53', '733962', '0d86be', '429370', '17a8bc', 'f27a43']
    produce = [
        ['5d8a38', '548752', '8dac49', '346027'],        # leafy greens
        ['9db440', 'c1c83f', 'bfd051', 'adc44e'],        # green apples
        ['df481d', 'b72b24', 'bc2226', 'd44c26'],        # tomatoes
        ['dab533', 'f6ce34', 'f2bd19', 'fbda42'],        # lemons
        ['98261a', 'bf2728', 'd85532', '9b1218'],        # red apples
        ['f79722', 'e27b13', 'e78936', 'ee6814'],        # oranges
        ['605637', '655333', '8b633c', '946f45'],        # kiwifruit
        ['9e6862', '8d4d45', '974637', 'b38357'],        # kūmara
        ['406438', '4c7131', '406927', '66923a'],        # avocados
        ['aab49a', '9fac96', 'b9b69e', 'a3aea1'],        # pumpkins
    ]

    def print_band(x, y, z, w, h, colour, variation=0):
        # Large patches of contrasting ink remain distinct in the
        # smallest atlas. The short bars below the badge are rules.
        component(x, y, z, w, h, .22, colour)
        mark = black if colour in (paper, porcelain, lemon) else paper
        if variation % 4 == 0:
            component(x, y+.111*h, z+.113, .616*w, .421*h, .16, mark, kind=1)
        elif variation % 4 == 1:
            component(x, y+.184*h, z+.117, .713*w, .194*h, .16, mark, roll=4.2)
        elif variation % 4 == 2:
            component(x, y+.284*h, z+.121, .96*w, .098*h, .12, mark)
            component(x-w*.193, y-.036*h, z+.136, .268*w, .323*h, .16, mark, kind=1)
        else:
            component(x, y+.146*h, z+.121, .88*w, .176*h, .14, mark)
            component(x, y, z+.121, .88*w, .053*h, .14, mark)
        component(x, y-.253*h, z+.12, .607*w, .052*h, .13, mark)

    def packet(x, y, z, w, h, body, ink, style):
        # Wrapped boxes, foil packets and tall gable-top milk cartons.
        if style == 1:
            component(x, y+h*.48, z, w*1.12, h*.962, w*.643, body, 3, 1)
            for t in [.67, .17]:
                component(x, y+h*t, z+w*.078, w*.898, .452*h, w*.426, body)
            for t in [.038, .952]:
                component(x, y+h*t, z, w, h*.077, .42, body)
            print_band(x, y+h*.527, z+w*.32, .733*w, .536*h, ink, 1)
            return
        rise = .804 if style == 2 else 1
        component(x, y+h*rise*.5, z, w, h*rise, w*.83, body, 3)
        top = y+h*rise
        if style == 2:
            for s in [-1, 1]:
                component(x, top+.069*h, z+s*w*.209, w, .164*h, .097*h, body,
                          0, pitch=-38*s)
            component(x, y+h*.978, z, w, .044*h, .719, ink)
        else:
            component(x, top-.434, z, w*1.006, .541, w*.845, ink)
        component(x, y+.111*h, z+w*.417, .984*w, .092*h, .096, ink)
        print_band(x, y+h*rise*.57, z+w*.416, .887*w, .519*h*rise, ink, style)
        if w >= 12:
            component(x+w*.282, y+.212*h, z+w*.425, w*.237, .063*h, .109, paper)

    def bottle(x, y, z, w, h, body, ink, cap, style):
        short = style in (1, 3)
        jar = style == 3
        s = .878 if short else .723
        radius = w*.472
        barrel(x, y+.059, z, radius, h*s, body, 2)
        component(x, y+h*s, z, radius*1.994, h*(.154 if short else .241),
                  radius*1.994, body, 2, 1)
        size = .92 if jar else .793 if short else .425
        if not short:
            barrel(x, y+h*.761, z, radius*.478, .147*h, body, 2)
        barrel(x, y+h*.902, z, radius*size, .098*h, cap, 2)
        base = y+(.104 if short else .19)*h
        wrap = (.703 if short else .426)*h
        barrel(x, base, z, radius+.051, wrap, ink)
        print_band(x, base+wrap*.502, z+radius+.042, radius*1.219, wrap*.648,
                   paper if style in (1, 2) else choose([body, ink]), style)
        if style in (1, 2):
            component(x, base+wrap*.528, z+radius+.199, radius*1.267, wrap*.234, .116, ink)

    def unit(l, base, span, row, pack, chilly=False, clinic=False):
        # A new case of stock shares its width, colour and label. Vary
        # the number of facings, cap heights and empty slots by case.
        x = l+1
        count = 0
        while x < l+span-4:
            j = (pack+row+count) % 8
            bottle_shape = chilly or j in (1, 3, 4, 6)
            ink = choose(chemist if clinic else dairy)
            body = choose(['3c281b', '4b321c', '8b501b', 'efebe3', 'd7d8d1'] if clinic else
                          ['f4ebcd', '96512e', '29523a', 'e29528', '542929', 'ba4130'])
            cap = choose([porcelain, porcelain, black, brass] if clinic else
                         [black, porcelain, brass, ink, vermilion])
            h = u(13.6, 19.2)
            w = u(6.4, 9.8) if bottle_shape else u(8.2, 14.4)
            if clinic:
                w *= .923
            copies = rng.randint(3, 8)
            for f in range(copies):
                if x+w > l+span-1:
                    return
                x += .5*w
                d = 40+u(-2, .84)
                if f > 1 and rng.random() < .054:
                    d -= w*1.132
                scale = u(.97, 1)
                if bottle_shape:
                    bottle(x, base, d, w, h*scale, body, ink, cap, (j+pack) % 4)
                else:
                    packet(x, base, d, .944*w, h*scale, ink if j%3 else body,
                           choose([porcelain, paper]) if j%2 else ink, (j+pack) % 4)
                x += .5*w+u(.08, .48)
            x += .96
            count += 1

    def ticket(x, y, z, tone, w=10.6, h=3.54):
        panel(x-w*.5, x+w*.5, y, y+h, z, .242, tone)
        k = paper if tone == black else black
        panel(x-.37*w, x+.099*w, y+.642*h, y+.792*h, z+.1, .13, k)
        panel(x-.37*w, x-.126*w, y+.397*h, y+.465*h, z+.1, .13, k)
        panel(x+.187*w, x+.374*w, y+.196*h, y+.569*h, z+.1, .13, k)

    def aisles(clinic=False):
        frame = 'ece9de' if clinic else 'd7d5c8'
        room('e7e4df' if clinic else 'e8e0ce')
        base = 58.6
        step = 22.54
        for k in range(5):
            left, right = k*104, min(512, k*104+104)
            width = right-left
            chilled = not clinic and k in (1, 4)
            rail = anthracite if chilled else frame
            label = lemon if clinic else paper
            accent = (leaf, ocean, ocean, leaf, '35b1a2')[k] if clinic else 'd46d29'
            panel(left, right, 0, 208, 13, 13, black if chilled else '98958b')
            panel(left, right, 1, 54, 46, 39, rail)
            panel(left+1, right-1, 3, 13, 47, 16, black)
            panel(left, right, 197, 212, 46, 43, rail)
            panel(left+2, right-2, 198, 210, 46.2, 1, accent if clinic else black)
            panel(left, right, 194, 196, 47, 9, 'ffe9bf', 5)
            for col in (left, right-2):
                panel(col, col+2, 24, 207, 47, 44, rail)
            if chilled:
                panel(left+2, left+3, 57, 192, 46, 2, 'f5efd7', 5)
            for r in range(6):
                y = base+step*r
                panel(left+2, right-2, y-3.41, y, 47, 42, rail, 3)
                panel(left+3, right-3, y-2.66, y-.65, 47.3, .629, '7b7972')
                unit(left+4, y, width-8, r, k, chilled, clinic)
                for j in range(4 if clinic else 3):
                    x = left+(j+.5)*width/(4 if clinic else 3)+u(-3.1, 2.7)
                    ticket(x, y-3.71, 48.011, label, 14 if clinic else 12)
            if chilled:
                panel(left+width*.5-1.24, left+width*.5+1.24, 53, 196, 48.3, 6, black)
                panel(left+width*.5-3.7, left+width*.5-2.2, 83, 127, 52, 4, silver, 2)


    def fruit(x, y, z, w, code):
        tint = choose(produce[code])
        h = w*u(.894, 1.148)
        if code == 0:
            component(x, y, z, w, .981*h, w*.847, '497330', 0, 1)
            for a in range(5):
                theta = a*1.257
                component(x+.252*w*sin(theta), y+.188*h*cos(theta), z+.237*w,
                          .57*w, h*.787, w*.232, choose(produce[0]), 0, 1, roll=theta*57)
        elif code == 9:
            # A ribbed grey crown pumpkin. The ribs all meet beneath
            # the stalk and the surface of the crate obscures the foot.
            for a in range(9):
                theta = a*.6981
                component(x+.277*w*sin(theta), y, z+.277*w*cos(theta),
                          .433*w, .721*h, .448*w, tint, 3, 1)
            rod((x, y+h*.23, z), (x+w*.071, y+h*.398, z), .059*w, '6b6e38')
        elif code == 7:
            component(x, y, z, .643*w, h*1.288, w*.677, tint, 0, 1, roll=u(31, 87))
        elif code == 8:
            component(x, y-.145*h, z, w*.781, .973*h, w*.803, tint, 3, 1)
            component(x, y+.191*h, z, w*.481, .64*h, w*.496, tint, 3, 1)
        else:
            component(x, y, z, w, h*(.816 if code == 2 else 1), w*.942, tint,
                      0 if code in (3, 5, 6) else 3, 1, roll=u(-28, 28))
            if code in (1, 2, 4):
                component(x, y+.425*h, z+.18*w, .082*w, .239*h, .08*w,
                          '524b21', 0, 2, roll=u(-32, 32))
                if rng.random() < .335:
                    component(x-.101*w, y+.392*h, z+.213*w,
                              w*.4, w*.12, w*.191, leaf, 0, 1, roll=31)

    def crate(l, width, base, code, tilt=True, size=1):
        colour = black if code in (3, 4, 5, 8) else '256d45' if code in (1, 2, 7) else '51462d'
        right = l+width
        height = 7.08 if tilt else 12
        panel(l, right, base, base+height, 49.2, 44, colour)
        panel(l+.313, right-.313, base+height-1.051, base+height, 49.9, 1.4, colour)
        for side in (l, right-1.36):
            panel(side, side+1.36, base, base+height+1.1, 49.2, 44, colour)
        count = max(2, round(width/(size*[13, 8.97, 6.32, 8.1, 8.83, 9.1, 6.8, 11.7, 10.6, 17.3][code])))
        pitch = (width-3.3)/count
        for row in range(3 if tilt else 2):
            for j in range(count-row%2):
                x = l+1.64+(j+.5+.5*(row%2))*pitch+u(-.123, .123)*pitch
                gap = .647 if tilt else .73
                y = base+height+pitch*(.135+gap*row+u(-.138, .172))
                z = 44-pitch*(.338+.704*row)+u(-.757, .965)
                if row == 2 and (code == 9 or rng.random() < .177):
                    continue
                fruit(x, y, z, pitch*u(.762, 1.064), code)
        if tilt:
            ticket(l+width*.42, base+.559, 50.61, black if code != 6 else lemon, 14, 7.26)

    def market():
        room('d8d6c8')
        panel(0, 512, 0, 216, 2, 2, anthracite)
        panel(0, 512, 2, 56, 48, 48, '272a2e')
        panel(0, 512, 191.9, 210, 51, 51, '34373b')
        panel(0, 512, 191.6, 195, 52, 4, black)
        panel(0, 512, 189.2, 191.6, 50, 9, 'ffedcb', 5)
        for x in (1, 219, 509):
            panel(x-2, x+2, 4, 213, 51, 51, anthracite)
        for i in range(85):
            panel(2+6*i, 4+6*i, 13, 37, 48.2, 1.081, black)
        rows = [
            [8, 0, 2, 3, 1, 4, 2],
            [0, 7, 1, 4, 3, 6, 5],
            [6, 8, 0, 5, 4, 2, 3],
            [3, 2, 4, 0, 9, 0, 1],
        ]
        for j, row in enumerate(rows):
            y = 57+j*32
            panel(0, 512, y-2, y, 49.7, 49.7, black)
            panel(0, 512, y-.34, y, 49.98, 2, silver, 2)
            for k, code in enumerate(row):
                x = k*73
                if j == 3 and k < 3:
                    unit(x+2, y, 69, j, k, chilly=True)
                    ticket(x+29, y-1, 50.2, black, 12, 5.69)
                else:
                    crate(x+1.41, 70.18, y, code)

    def bins():
        # Transparent lower layer for corner shops. Individual produce
        # drawers also project onto the real stepped stands in large stores.
        room('e6e1cf', foreground=True)
        for k, x in enumerate((13, 298)):
            panel(x, x+187, 5, 78, 5, 17, 'c09a6a', 1)
            panel(x, x+187, 3, 17, 51, 52, 'a78254', 1)
            panel(x, x+187, 2, 6, 52, 4, '403633')
            for j in range(3):
                lf = x+j*62
                crate(lf+1, 60.22, 16, [9, 7, 9, 2, 4, 5][k*3+j], False)
                crate(lf+1, 60.22, 46, [9, 8, 6, 1, 5, 3][k*3+j], False)
                panel(lf, lf+1.26, 5, 37, 52, 41, 'caab7d', 4)
                panel(lf, lf+1.26, 41, 68, 51, 41, 'caab7d', 4)
                ticket(lf+20, 25, 54, black, 14, 8)
            for y in (14, 44):
                panel(x-.725, x+187, y, y+6, 53, 9, 'd5b789', 1)


    def hardware():
        room('dddbd1')
        for j in range(5):
            x = j*102
            colour = [ocean, 'b72b1d', 'aa231e', '207c78', lemon][j]
            panel(x, x+102, 0, 221, 12, 12, '6a635e')
            panel(x, x+102, 4, 57, 43, 42, black)
            panel(x, x+102, 206, 221, 32, 33, colour)
            for y in [19, 38]:
                panel(x, x+102, y, y+1.91, 43.2, 3, silver)
            for y in [57, 94, 139, 204]:
                panel(x, x+102, y-4.6, y, 49, 48, '343738')
                for i in range(3):
                    ticket(x+12+33*i, y-4, 49.59, lemon)
            for i in [x, x+100]:
                panel(i, i+2, 3, 225, 49.1, 49, '383d3e')
            for i in range(4):
                u0 = x+14+24*i
                barrel(u0, 57, 36, 11.24, 27.14, porcelain, 3)
                barrel(u0, 57, 36, 11.58, 1.3, silver, 2)
                barrel(u0, 83, 36, 11.63, 2.49, colour, 2)
                print_band(u0, 70, 47.2, 15.1, 13.5, colour, i)
            for i in range(3):
                u0 = x+18+32*i
                y, pitch = 94, [11.62, 9.65, 8.36][(j+i)%3]
                for row in range(int(40/pitch)):
                    component(u0, y+pitch*.5, 33, 30.7, pitch-.492, 29, colour)
                    print_band(u0+6, y+pitch*.5, 47.63, 15.6, pitch*.74, black, i)
                    component(u0-10, y+pitch*.5, 47.6, 7.8, pitch*.652, .104, paper)
                    y += pitch
            for i in range(6):
                u0 = x+10+16.23*i
                drop = 194-2*(i%2)
                if j == 0:
                    # Paintbrushes, hanging ferrule and varnished handle.
                    barrel(u0, drop-25.2, 39, 1.662, 21.1, 'bd8552', 1)
                    component(u0, drop-27, 39, 8.321, 7.073, 4.3, silver, 2)
                    component(u0, drop-39, 39, 8.014, 17.082, 3.515, 'd5c495', 4)
                    continue
                if j == 3:
                    # A rolled flexible hose and a paper waist band.
                    centre = drop-21.1
                    for k in range(13):
                        a, c = k*2*pi/13, (k+1)*2*pi/13
                        rod((u0+5.45*cos(a), centre+12.17*sin(a), 40),
                            (u0+5.45*cos(c), centre+12.17*sin(c), 40), 1.418, black)
                    print_band(u0, centre, 41.713, 14, 8.5, colour, i)
                    continue
                panel(u0-6.9, u0+6.9, drop-14.73, drop, 38, .415, paper)
                panel(u0-6.9, u0+6.9, drop-3.42, drop, 38.33, .515, colour)
                rod((u0, drop-10, 42), (u0, drop-34, 42), 1.06, silver, 2)
                barrel(u0, drop-48, 42, 2.83, 17, black, 3)
                barrel(u0, drop-47, 42, 2.94, 9, colour, 3)
                if j%2:
                    component(u0, drop-10, 42, 13.23, 4.87, 4.42, silver, 2, roll=i*.93)
                else:
                    component(u0, drop-8, 42, 4.071, 6.52, 1.97, silver, 2)

    return aisles, lambda: aisles(True), market, bins, hardware
