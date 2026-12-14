<?php

namespace Database\Seeders;

use App\Models\ContractTemplate;
use Illuminate\Database\Seeder;

class ContractTemplateSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $headerData = [
            'title' => 'CONTRATO PRIVADO DE PRESTACIÓN DE SERVICIOS',
            'intro_paragraph' => 'Conste por el presente, un contrato privado de prestación de Servicios para Anteproyectos Constructivos, de acuerdo a los Artículos 450, 519 y 1297 del Código Civil, que con el solo reconocimiento de firmas y rúbricas será elevado a la categoría de instrumento público, y estará sujeto al tenor de las siguientes cláusulas:',
            'project_focus_options' => ['Vivienda', 'Comercio', 'Salud'],
            'company_email' => 'bimeticasrl@gmail.com',
            'company_whatsapp' => '71212168',
            'signature_city' => 'La Paz',
            'signer_name' => 'JOEL EDUARDO FRANCO RIVAS DELGADO',
            'signer_ci' => 'C.I. Nro. 12376082',
            'signer_company' => 'DISEÑO Y CONSTRUCCIÓN BIMETICA S.R.L.',
            'signer_role' => 'LA EMPRESA',
        ];

        $clauses = [
            [
                'order' => 1,
                'key' => 'clausula_1',
                'heading' => 'PRIMERA. (DE LAS PARTES CLIENTES).-',
                'body' => "Son partes del presente contrato:\n1.1 El Sr. (a): {{cliente_nombre}}, mayor de edad, hábil por derecho, titular de la Cédula de Identidad {{cliente_ci}}, con domicilio {{cliente_domicilio}} quien en adelante y para efectos del presente contrato se denominará el CLIENTE.\n1.2 DISEÑO Y CONSTRUCCIÓN BIMETICA S.R.L., Empresa de Diseño Arquitectónico, Construcción y Desarrollo Inmobiliario debidamente constituida bajo la ley boliviana, con personalidad jurídica, registrada ante el Servicio Plurinacional de Registro de Comercio (SEPREC) bajo Matrícula de Comercio Nº 591905020, con NIT 591905020, domiciliada en la Av. 16 de Julio, edificio San Pablo, piso 5, oficina 506, Zona Central de la ciudad de La Paz, legalmente representada por el Sr. JOEL EDUARDO FRANCO RIVAS DELGADO, mayor de edad, hábil por derecho, con C.I. No. 12376082, Apoderado en virtud del Testimonio de Poder No. 031/2025 de fecha 10 de Enero de 2025, otorgado ante la Notaría de Fe Pública No. 022 del Distrito Judicial de La Paz, a cargo de la Abg. Susana Felipa Alanoca Condori, quien para efectos del presente contrato se denominará la “EMPRESA”.\n1.3 En adelante podrán denominarse individualmente como “PARTE” y en conjunto como “PARTES”.",
                'is_active' => true,
            ],
            [
                'order' => 2,
                'key' => 'clausula_2',
                'heading' => 'SEGUNDA. (ANTECEDENTES).-',
                'body' => 'La EMPRESA declara ser una empresa inmobiliaria habilitada legalmente para el diseño de proyectos arquitectónicos en general, proyectos inmobiliarios, y servicios complementarios a dichos proyectos, y cuenta con amplia experiencia para ofertar el servicio objeto del presente contrato.',
                'is_active' => true,
            ],
            [
                'order' => 3,
                'key' => 'clausula_3',
                'heading' => 'TERCERA. (NATURALEZA DEL CONTRATO).-',
                'body' => 'El presente contrato de servicio es de naturaleza privada, por tanto, su aplicación e interpretación deberá realizarse en el marco de los preceptos contenidos en el código Civil, por lo que se estipula expresamente que el servicio prestado por la EMPRESA queda exento del régimen laboral, así como del pago de cualquier indemnización y/o beneficio social.',
                'is_active' => true,
            ],
            [
                'order' => 4,
                'key' => 'clausula_4',
                'heading' => 'CUARTA. (OBJETO DEL CONTRATO).-',
                'body' => "El CLIENTE, por así convenir a su interés, sin que medie dolo, presión o vicio del consentimiento alguno, decide contratar el servicio (s) ofertado (s) por la EMPRESA, quien se compromete y obliga a ejecutar todos los actos necesarios para la elaboración y entrega del siguiente servicio (s) de: {{servicios_seleccionados}} con sus respectivos productos, de acuerdo al siguiente cuadro:\n{{tabla_servicios}}\n4.2 El servicio (s) será enfocado a un proyecto de: {{enfoque_proyecto}}",
                'is_active' => true,
            ],
            [
                'order' => 5,
                'key' => 'clausula_5',
                'heading' => 'QUINTA. (VIGENCIA, ETAPAS DEL SERVICIO Y PLAZO DE ENTREGA).-',
                'body' => "El presente contrato tendrá vigencia desde el día de su suscripción.\n\na) El servicio (s) 1,2,3 y/o 4 se proveerá en las siguientes etapas: a) Medición, del inmueble en metros cuadrados (m2), (podría ser realizada en tiempo pre-contractual).\nb) Diseño, compuesta por 3 únicas \"presentaciones\" para realizar ajustes que no representen modificación del objeto. Las presentaciones podrán ser reducidas por acuerdo de PARTES o por la naturaleza del servicio, la realización de cada presentación será refrendada por el CLIENTE.\nc) Entrega del producto mediante ACTA y de acuerdo al servicio. En caso de solicitar la entrega digital anticipada del diseño (planos y renders etc.) el CLIENTE deberá cancelar el 100% del precio establecido.\n5.1 Las fechas y plazos para la ejecución de las etapas descritas serán estipuladas en el PLAN DE PAGOS bajo acuerdo de PARTES, este último forma parte inherente e indivisible de este contrato.\n5.2 El servicio (s) 5,6,y/u 7 compuesta por 2 únicas \"presentaciones\"; en cuanto a los servicios 8,9 y/o 10 será de etapa única.",
                'is_active' => true,
            ],
            [
                'order' => 6,
                'key' => 'clausula_6',
                'heading' => 'SEXTA. (PRECIO Y FORMA DE PAGO).-',
                'body' => "6.1 El precio total por la prestación del servicio(s) es de {{precio_total}}, en función {{superficie}} con un arancel de {{arancel}} al diseño, según la cotización aprobada por las PARTES.\n6.2 El pago para el servicio (s) se realizará al contado o en cuotas, en este último caso en sujeción a los porcentajes, montos y plazos consignados en el PLAN DE PAGOS elaborado por la EMPRESA bajo acuerdo de PARTES.\n6.3 Para la totalidad de servicios. El pago al contado o en cuotas no será objeto de devolución por tratarse de una prestación de servicio inmediata. Tampoco serán objeto de devolución los pagos pre-contractuales.",
                'is_active' => true,
            ],
            [
                'order' => 7,
                'key' => 'clausula_7',
                'heading' => 'SÉPTIMA. (REAJUSTE DE PRECIO, DISEÑO U OBJETO).-',
                'body' => "7.1 Para el servicio (s) 1,2,3 y/o 4 que se encuentren en etapa de diseño (y sus presentaciones), la solicitud del CLIENTE sobre; a) disminución del metraje en los planos o diseño o, b) modificación del objeto del presente contrato (sea en su componente servicio o sus productos, enfoque, ubicación, metraje o dimensión) que lo redujere, si dará lugar a la disminución del precio. La solicitud del incremento en los componentes citados, incrementará el precio.\n7.2 Para el servicio (s) 1,2,3 y/o 4 El CLIENTE contará con un plazo improrrogable de 24 horas posteriores al día de la medición del servicio (s) para realizar observaciones, así mismo contará con igual plazo después de cada presentación en etapa de diseño, para realizar observaciones o sugerencias al proyecto sin afectar el objeto del presente contrato, así mismo este último (presentaciones) también incluyen a los servicios 5,6 y 7. Estos plazos no corresponderá para el servicio (s) 8,9 y/u 10.\n7.3 Para la totalidad de servicios, en caso de que factores inherentes al inmueble objeto del servicio emerjan de forma imprevista y limiten el mismo mientras se ejecuta, la EMPRESA sugerirá adecuaciones pertinentes que deberá aprobar el CLIENTE en este caso tampoco se disminuirá el precio por disminución de metraje.\n7.4 En el caso de los numerales 7.1, 7.2 y 7.3 se podrá modificar el PLAN DE PAGOS y el plazo de entrega.\n7.5 Únicamente para el servicio (s) 1,2,5,6 y/o 7 se establece que, si el diseño solicitado por el CLIENTE se encontrara fuera de norma, los planos del diseño a entregarse contarán únicamente con el sello de la empresa, quedando establecido que el CLIENTE, se hace responsable del diseño solicitado y se deslinda a LA EMPRESA de cualquier responsabilidad que sugiere en otra instancia posterior.",
                'is_active' => true,
            ],
            [
                'order' => 8,
                'key' => 'clausula_8',
                'heading' => 'OCTAVA. (MOROSIDAD Y SUS PENALIDADES).-',
                'body' => "8.1 La EMPRESA se obliga al pago del 1% de la cuota restante establecida en el PLAN DE PAGOS, por cada semana de retraso en la entrega del producto (s), o devuelto en el caso del pago al contado.\n8.2 El CLIENTE se obliga al pago del 1% de la cuota restante, establecidas en el PLAN DE PAGOS, por cada semana de retraso en el pago. Queda exento de esta penalidad el pago al contado.\n8.3 La PARTE que incurra en cualquiera de las situaciones precedentes ingresará en mora sin necesidad de intimación o requerimiento judicial o extrajudicial alguno en el marco del Art. 341 del Código Civil, convirtiendo la obligación en líquida y exigible para cuyo cobro el contrato adquiere fuerza ejecutiva.",
                'is_active' => true,
            ],
            [
                'order' => 9,
                'key' => 'clausula_9',
                'heading' => 'NOVENA. (OBLIGACIONES DEL CLIENTE).-',
                'body' => "Sin perjuicio de las demás obligaciones de este contrato.\n\n9.1 Entregar a la EMPRESA y presentar toda la documentación e información que corresponda sobre el inmueble para el logro del objeto.\n9.2 Cumplir con los plazos a los que se obliga por el presente contrato y el PLAN DE PAGOS.\n9.3 Realizar sin demora el pago al contado o los programados en el PLAN DE PAGOS.\n9.4 Comunicar oportunamente a la EMPRESA las irregularidades encontradas en la provisión del servicio a fin de que, de forma conjunta, se establezcan plazos y formas para su corrección.\n9.5 Recepcionar el producto del servicio suscribiendo el ACTA DE ENTREGA transcurridas setenta y dos (72) horas de comunicada su disponibilidad por parte de la EMPRESA.",
                'is_active' => true,
            ],
            [
                'order' => 10,
                'key' => 'clausula_10',
                'heading' => 'DÉCIMA. (DE LA RESPONSABILIDAD DE LA EMPRESA).-',
                'body' => "LA EMPRESA se obliga a:\n\n10.1 Entregar y respetar los plazos establecidos en el PLAN DE PAGOS y este contrato.\n10.2 Entregar el producto final del servicio descrito en la CLÁUSULA CUARTA y el ACTA DE ENTREGA a la conclusión del mismo, por sí o por intermedio de su \"Agente del Servicio\".\n10.3 Brindar información sobre las cualidades, factores del inmueble y avance del servicio.\n10.4 En caso de no tener una aceptación en diseño del cliente hasta la primera presentación, la empresa se compromete a retener un 10% del total del proyecto y el saldo será devuelto al cliente.",
                'is_active' => true,
            ],
            [
                'order' => 11,
                'key' => 'clausula_11',
                'heading' => 'DÉCIMA PRIMERA. (SERVICIOS ADICIONALES).-',
                'body' => 'En caso de que el CLIENTE solicite la realización de trámites adicionales subsiguientes al servicio(s) inicial, acepta el incremento del precio de los mismos, extremo que consta en documentación suscrita por las PARTES que será adjuntada al presente contrato.',
                'is_active' => true,
            ],
            [
                'order' => 12,
                'key' => 'clausula_12',
                'heading' => 'DÉCIMA SEGUNDA. (DEL AGENTE DEL SERVICIO).-',
                'body' => 'La EMPRESA comunicará al CLIENTE la designación de un "Agente del Servicio" (Ejecutivo de venta) quien, por su encargo y bajo su supervisión, coadyuvará en la materialización del objeto del contrato en el marco estricto del mismo y vigilará el cumplimiento del cronograma establecido en el FORMULARIO INICIAL y PLAN DE PAGOS, sin facultades para modificar el contrato.',
                'is_active' => true,
            ],
            [
                'order' => 13,
                'key' => 'clausula_13',
                'heading' => 'DÉCIMA TERCERA. (INTRANSFERIBILIDAD DEL CONTRATO).-',
                'body' => 'Las PARTES bajo ningún título podrán ceder o subrogar total o parcialmente este contrato, salvo casos de imposibilidad sobreviniente.',
                'is_active' => true,
            ],
            [
                'order' => 14,
                'key' => 'clausula_14',
                'heading' => 'DÉCIMA CUARTA. (CONFIDENCIALIDAD).-',
                'body' => 'Durante la ejecución del contrato, las PARTES están obligadas a guardar, en la más absoluta reserva y confidencialidad, toda la información que se produzca o llegue a conocer de ambos, no pudiendo compartirla con terceros.',
                'is_active' => true,
            ],
            [
                'order' => 15,
                'key' => 'clausula_15',
                'heading' => 'DÉCIMA QUINTA. (IMPOSIBILIDAD SOBREVINIENTE).-',
                'body' => "15.1 Ninguna de las PARTES será responsable por las demoras en el cumplimiento parcial o total ocasionado por situaciones (aprobadas) de imposibilidad sobreviniente (art. 577 del Código Civil; fuerza mayor o caso fortuito).\n15.2 La PARTE imposibilitada comunicará por escrito a la otra PARTE dentro de las cuarenta y ocho (48) horas de sucedido el hecho, indicando las causas que motivan el incumplimiento, informando el periodo en el que estima que no podrá desempeñar alguna o todas las obligaciones.\n15.3 Dentro de los tres (3) días hábiles subsiguientes de comunicado el hecho las PARTES tendrán la facultad de calificar y aprobar la situación de imposibilidad sobreviniente que efectivamente tuvieren consecuencia sobre la ejecución del contrato; si fuera aprobada, se podrá adicionar un plazo al servicio a ser considerado en el PLAN DE PAGOS para el cumplimiento de la obligación(s) pendientes; si fuera negada podrán resolver el contrato ciñéndose a la CLÁUSULA DÉCIMA SEXTA.\n15.4 Si una situación o causal de imposibilidad sobreviniente impide realizar el servicio, durante un periodo de veinte (20) días calendario, las PARTES se reunirán para decidir de común acuerdo si ceden o subrogan el contrato, extienden el plazo, o resuelven el contrato ciñéndose a la CLÁUSULA DÉCIMA SEXTA.",
                'is_active' => true,
            ],
            [
                'order' => 16,
                'key' => 'clausula_16',
                'heading' => 'DÉCIMA SEXTA. (AUTORÍA DEL DISEÑO).-',
                'body' => 'Las partes reconocen que el diseño final y modelado en 3D son elaborados y de autoría de la EMPRESA, por lo que la misma se reserva el derecho de hacer uso de la misma en redes sociales y cualquier otra plataforma digital, protegiendo datos que comprometan al CLIENTE, como la dirección donde se ejecutó el proyecto, el nombre del cliente, el costo, departamento y/o ciudad, número de Folio Real, Número de Código Catastral y demás datos técnicos y/o de propiedad, que conciernen solamente al CLIENTE.',
                'is_active' => true,
            ],
            [
                'order' => 17,
                'key' => 'clausula_17',
                'heading' => 'DÉCIMA SÉPTIMA. (TERMINACIÓN DEL CONTRATO).-',
                'body' => "El presente contrato concluirá por:\n\n17.1 Por cumplimiento del Contrato.\nTanto el CLIENTE como la EMPRESA darán por terminado el presente contrato, una vez que se haya dado cumplimiento a todas las condiciones y estipulaciones contenidas en el mismo.\n17.2 Por resolución del Contrato.\nComo forma excepcional de terminar el contrato, el CLIENTE y la EMPRESA acuerdan las siguientes causales para procesar la resolución extrajudicial del contrato por incumplimiento.\n17.2.1 Resolución a requerimiento del CLIENTE, por causales atribuibles a la EMPRESA\na) Por incumplimiento de la CLÁUSULA DÉCIMA.\nb) Por disolución de la EMPRESA.\nc) Por causales de imposibilidad sobreviniente.\n17.2.2 Resolución a requerimiento de la EMPRESA por causas atribuibles al CLIENTE\na) Por abandono o desistimiento unilateral del servicio (s), sea de forma expresa o tácita, por el lapso de cuarenta y ocho (48) horas, en cualquier etapa.\nb) Por incumplimiento de la CLÁUSULA NOVENA.\nc) Por causal de imposibilidad sobreviniente.\n17.3 Por mutuo acuerdo de PARTES.\nLa resolución por mutuo acuerdo de PARTES podrá ser invocada en cualquier momento, deberá constar mediante ACTA, cancelando, si corresponde, el pago de los montos adeudados por las prestaciones ejecutadas.\n17.4 Reglas aplicables a la Resolución.\nEn el marco del artículo 569 del Código Civil, para proceder a la resolución del contrato de pleno derecho (sin necesidad de mediación judicial) por cualquiera de las causales señaladas en los numerales 17.2.1 y 17.2.2, la PARTE afectada comunicará a la otra PARTE su intención hacer valer la cláusula resolutoria dentro de las cuarenta y ocho (48) horas de producida la causal y estableciendo claramente la misma.\n\nSi dentro de tres (3) días hábiles siguientes a la fecha de notificación, se subsana la causal, se normalizará el desarrollo del servicio continuando con la obligación (s) pendiente (s). El requirente de la resolución expresa su conformidad con la solución comunicando a la otra PARTE, expresa o tácitamente, en cuyo caso la intención de resolución se dará por retirada.\n\nSi al vencimiento del término de los tres (3) días hábiles no existiese ninguna respuesta, el proceso de resolución continuará, a cuyo fin la PARTE afectada comunicará, a la otra PARTE que la resolución del contrato se ha hecho efectiva.",
                'is_active' => true,
            ],
            [
                'order' => 18,
                'key' => 'clausula_18',
                'heading' => 'DÉCIMA OCTAVA. (CIERRE DEL CONTRATO).-',
                'body' => "18.1 Terminado el contrato, por su cumplimiento, las PARTES firmarán un ACTA DE ENTREGA manifestando los términos de recepción del servicio efectivamente ejecutado, su aceptación y conformidad.\n18.2 Terminado el contrato, por resolución, las PARTES realizarán la conciliación de cuentas finales a efectos de determinar cualquier saldo pendiente de pago si hubiere o correspondiere, emitiendo un ACTA DE CIERRE del contrato. De existir saldos pendientes de pago la PARTE que las deba incurre en mora sin necesidad de intimación o requerimiento judicial o extrajudicial alguno en el marco del art. 341 num. I del Código Civil, convirtiendo la obligación en líquida y exigible para cuyo cobro el contrato adquiere fuerza ejecutiva reconocida por las PARTES mediante este contrato.",
                'is_active' => true,
            ],
            [
                'order' => 19,
                'key' => 'clausula_19',
                'heading' => 'DÉCIMA NOVENA. (DECLARACIONES DE LAS PARTES).-',
                'body' => 'Las PARTES declaran que la celebración y la ejecución de este contrato se regirán por los principios de la probidad y buena fe y que en caso de que exista nulidad parcial respecto a cualquier estipulación del contrato, serán válidas las demás disposiciones contractuales, no afectando la validez de este documento en sus términos generales.',
                'is_active' => true,
            ],
            [
                'order' => 20,
                'key' => 'clausula_20',
                'heading' => 'VIGÉSIMA. (MODIFICACIÓN AL CONTRATO Y CONTROVERSIAS).-',
                'body' => 'El contrato podrá ser modificado mediante acuerdo de PARTES a través de addenda o el FORMULARIO INICIAL y PLAN DE PAGOS cuando se trate del monto y/o plazos. Cualquier controversia que surja entre las PARTES, en relación directa o indirecta con el presente contrato, será resuelta en primera instancia por medio de la conciliación entre PARTES y solo en caso de no llegar a un acuerdo se podrá acudir a una instancia extracontractual.',
                'is_active' => true,
            ],
            [
                'order' => 21,
                'key' => 'clausula_21',
                'heading' => 'VIGÉSIMA PRIMERA. (NOTIFICACIONES).-',
                'body' => "21.1 Para todas las comunicaciones y notificaciones obligadas por el presente contrato, LAS PARTES aceptan como válidas las efectuadas por medio escrito en los domicilios señalados en la CLÁUSULA PRIMERA o a los siguientes correos electrónicos y/o números de WhatsApp:\nEl CLIENTE: {{cliente_correo}} ; WhatsApp: {{cliente_whatsapp}}\nLA EMPRESA, correo electrónico: {{empresa_correo}} ; WhatsApp: {{empresa_whatsapp}}\n21.2 Las Partes deberán notificar cualquier cambio de domicilio, correo electrónico y WhatsApp dentro de las cuarenta y ocho (48) de producido dicho cambio.",
                'is_active' => true,
            ],
            [
                'order' => 22,
                'key' => 'clausula_22',
                'heading' => 'VIGÉSIMA SEGUNDA. (CONFORMIDAD).-',
                'body' => "Las PARTES declaramos nuestra plena conformidad con todas y cada una de las cláusulas precedentes, obligándose a su fiel y estricto cumplimiento, sin que exista en el mismo dolo o violencia, dando fe de ello firmamos al pie en doble ejemplar en la ciudad de {{ciudad}}, a los {{fecha_literal}}\n{{firmas}}",
                'is_active' => true,
            ],
        ];

        ContractTemplate::updateOrCreate(
            ['name' => 'Contrato Privado de Prestación de Servicios — Bimetica'],
            [
                'header_data' => $headerData,
                'clauses' => $clauses,
                'is_active' => true,
            ]
        );
    }
}
