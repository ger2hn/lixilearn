
export const tenses = [
    {
      title: "Simple Present",
      use: "S + to be/V + O",
      link: "/tenses/present_simple",
      icon: 'repeat',
      bgColor: '#EFF6FF',
      iconColor: '#2563EB'
    },
    {
      title: "Present Continuous",
      use: "S + to be + V-ing + O",
      link: "/tenses/present_continuous",
      icon: 'activity',
      bgColor: '#F0FDF4',
      iconColor: '#16A34A'
    },
    {
      title: "Present Perfect",
      use: "S + have/has + V3 + O",
      link: "/tenses/present_perfect",
      icon: 'check-circle',
      bgColor: '#FFF7ED',
      iconColor: '#D97706'
    },
    {
      title: "Present Perfect Continuous",
      use: "S + have/has + been + V-ing + O",
      link: "/tenses/present_perfect_continuous",
      icon: 'clock',
      bgColor: '#F5F3FF',
      iconColor: '#7C3AED'
    },
    { 
      title: "Simple Past", 
      use: "S + V2 + O", 
      link: "/tenses/simple_past",
      icon: 'power',
      bgColor: '#FEF2F2',
      iconColor: '#DC2626'
    },
    {
      title: "Past Continuous",
      use: "S + was/were + V-ing + O",
      link: "/tenses/past_continuous",
      icon: 'trending-down',
      bgColor: '#F0F9FF',
      iconColor: '#0284C7'
    },
    {
      title: "Past Perfect",
      use: "S + had + V3 + O",
      link: "/tenses/past_perfect",
      icon: 'corner-up-left',
      bgColor: '#F5FBFF',
      iconColor: '#0369A1'
    },
    {
      title: "Past Perfect Continuous",
      use: "S + had + been + V-ing + O",
      link: "/tenses/past_perfect_continuous",
      icon: 'rotate-ccw',
      bgColor: '#FFFBEB',
      iconColor: '#B45309'
    },
    {
      title: "Simple Future",
      use: "S + will + V + O",
      link: "/tenses/future_simple",
      icon: 'arrow-up-right',
      bgColor: '#EEF2FF',
      iconColor: '#4338CA'
    },
    {
      title: "Future Continuous",
      use: "S + will + be + V-ing + O",
      link: "/tenses/future_continuous",
      icon: 'trending-up',
      bgColor: '#F0FDF9',
      iconColor: '#047857'
    },
    {
      title: "Future Perfect",
      use: "S + will + have + V3 + O",
      link: "/tenses/future_perfect",
      icon: 'target',
      bgColor: '#FDF2F8',
      iconColor: '#BE185D'
    },
    {
      title: "Future Perfect Continuous",
      use: "S + will + have + been + V-ing + O",
      link: "/tenses/future_perfect_continuous",
      icon: 'compass',
      bgColor: '#FAFAF9',
      iconColor: '#52525B'
    },
    {
      title: "Near Future",
      use: "S + to be + going to + V + O",
      link: "/tenses/near_future",
      icon: 'navigation',
      bgColor: '#F5F5F4',
      iconColor: '#44403C'
    },
  ];

export const getTenseVietnamese = (tense: string): string | undefined => {
  switch (tense) {
    case "near_future":
      return `#### **Giải thích tiếng Việt**

Cấu trúc **be going to** thường diễn tả dự định đã có từ trước hoặc dự đoán dựa trên dấu hiệu hiện tại.

#### **Cách dùng và cấu trúc**

- Dự định/kế hoạch: _I'm going to learn Japanese next year._ (Tôi định học tiếng Nhật vào năm sau.)
- Dự đoán có căn cứ: _Look at those clouds! It's going to rain._ (Nhìn những đám mây kia kìa! Trời sắp mưa.)

Cấu trúc: **S + am/is/are + going to + động từ nguyên mẫu**. Phủ định thêm **not** sau động từ **to be**. Câu hỏi đảo **am/is/are** lên trước chủ ngữ.

#### **Ví dụ**

- _They are going to move to a new apartment._ (Họ dự định chuyển đến căn hộ mới.)
- _Is she going to attend the meeting?_ (Cô ấy có định tham dự cuộc họp không?)`;
    case "future_perfect_continuous":
      return `#### **Giải thích tiếng Việt**

Thì tương lai hoàn thành tiếp diễn nhấn mạnh khoảng thời gian một hành động sẽ diễn ra liên tục tính đến một mốc trong tương lai.

#### **Cách dùng và cấu trúc**

- Nhấn mạnh thời lượng đến mốc tương lai: _By July, she will have been working here for ten years._ (Đến tháng Bảy, cô ấy sẽ làm việc ở đây được mười năm.)
- Nêu hoạt động kéo dài trước một sự việc tương lai: _They will have been traveling for a day when they arrive._ (Khi đến nơi, họ sẽ đã đi đường suốt một ngày.)

Cấu trúc: **S + will have been + V-ing**. Phủ định: **S + will not have been + V-ing**. Câu hỏi: **Will + S + have been + V-ing?** Thường dùng với **for** và một mốc tương lai.

#### **Ví dụ**

- _By noon, I will have been studying for three hours._ (Đến trưa, tôi sẽ học được ba tiếng.)
- _How long will you have been living here by next year?_ (Đến năm sau, bạn sẽ sống ở đây được bao lâu?)`;
    case "future_perfect":
      return `#### **Giải thích tiếng Việt**

Thì tương lai hoàn thành diễn tả hành động sẽ hoàn tất trước một thời điểm hoặc hành động khác trong tương lai.

#### **Cách dùng và cấu trúc**

- Hoàn tất trước một mốc tương lai: _By next June, I will have graduated._ (Đến tháng Sáu năm sau, tôi sẽ tốt nghiệp.)
- Hoàn tất trước hành động khác: _She will have finished dinner before we arrive._ (Cô ấy sẽ ăn tối xong trước khi chúng ta đến.)

Cấu trúc: **S + will have + V3**. Phủ định: **S + will not have + V3**. Câu hỏi: **Will + S + have + V3?** Các cụm **by**, **by the time**, **before** thường đi kèm.

#### **Ví dụ**

- _They will have completed the project by Friday._ (Họ sẽ hoàn thành dự án trước thứ Sáu.)
- _Will you have read the book by then?_ (Đến lúc đó bạn sẽ đọc xong cuốn sách chứ?)`;
    case "future_simple":
      return `#### **Giải thích tiếng Việt**

Thì tương lai đơn diễn tả dự đoán, quyết định ngay lúc nói, lời hứa, đề nghị hoặc sự việc sẽ xảy ra trong tương lai.

#### **Cách dùng và cấu trúc**

- Dự đoán: _It will rain tomorrow._ (Ngày mai trời sẽ mưa.)
- Quyết định tức thời: _I'll answer the phone._ (Tôi sẽ nghe điện thoại.)
- Lời hứa/đề nghị: _I will help you with your homework._ (Tôi sẽ giúp bạn làm bài tập.)

Cấu trúc: **S + will + động từ nguyên mẫu**. Phủ định: **will not (won't) + động từ nguyên mẫu**. Câu hỏi: **Will + S + động từ nguyên mẫu?**

#### **Ví dụ**

- _She won't forget your birthday._ (Cô ấy sẽ không quên sinh nhật bạn.)
- _Will they join us for dinner?_ (Họ sẽ ăn tối cùng chúng ta chứ?)`;
    case "past_perfect_continuous":
      return `#### **Giải thích tiếng Việt**

Thì quá khứ hoàn thành tiếp diễn nhấn mạnh một hành động đã diễn ra liên tục trong một khoảng thời gian trước một thời điểm hoặc hành động khác trong quá khứ.

#### **Cách dùng và cấu trúc**

- Hành động kéo dài trước một sự việc quá khứ: _They had been waiting for an hour before the bus arrived._ (Họ đã chờ suốt một tiếng trước khi xe buýt đến.)
- Hành động kéo dài đến một mốc quá khứ: _By 8 PM, she had been working for five hours._ (Đến 8 giờ tối, cô ấy đã làm việc được năm tiếng.)
- Nêu nguyên nhân của trạng thái trong quá khứ: _She was tired because she had been working all day._ (Cô ấy mệt vì đã làm việc cả ngày.)

Cấu trúc: **S + had been + V-ing**. Phủ định: **S + had not been + V-ing**. Câu hỏi: **Had + S + been + V-ing?** Các cụm **for**, **since**, **all day** thường cho biết khoảng thời gian.

#### **Ví dụ**

- _I had been running for 30 minutes before it started raining._ (Tôi đã chạy được 30 phút trước khi trời bắt đầu mưa.)
- _His hands were dirty because he had been painting the walls._ (Tay anh ấy bẩn vì anh ấy đã sơn tường.)`;
    case "past_perfect":
      return `#### **Giải thích tiếng Việt**

Thì quá khứ hoàn thành diễn tả hành động đã xảy ra trước một hành động hoặc thời điểm khác trong quá khứ. Thì này giúp làm rõ sự việc nào xảy ra trước.

#### **Cách dùng**

- **Hành động hoàn tất trước một hành động quá khứ khác:** _When I arrived, she had already left._ (Khi tôi đến, cô ấy đã rời đi.)
- **Hành động hoàn tất trước một mốc thời gian trong quá khứ:** _By 10 AM, they had eaten breakfast._ (Trước 10 giờ sáng, họ đã ăn sáng.)
- **Dùng trong lời nói gián tiếp hoặc câu điều kiện loại ba:** _She said she had visited Paris._ (Cô ấy nói rằng cô ấy đã đến Paris.)

#### **Cấu trúc**

- **Khẳng định:** S + had + V3. _He had finished his homework before dinner._ (Anh ấy đã làm xong bài tập trước bữa tối.)
- **Phủ định:** S + had not (hadn't) + V3. _We hadn't met him before the party._ (Chúng tôi chưa gặp anh ấy trước bữa tiệc.)
- **Câu hỏi:** Had + S + V3? _Had you studied English before moving to the UK?_ (Bạn đã học tiếng Anh trước khi chuyển đến Anh chưa?)

Các cụm **before**, **after**, **already**, **by the time**, **never** và **just** thường đi với thì này. Trong câu có hai sự việc quá khứ, quá khứ hoàn thành thường đánh dấu sự việc xảy ra trước.

#### **Ví dụ**

- _By the time we reached the station, the train had already left._ (Khi chúng tôi đến ga, tàu đã rời đi.)
- _He hadn't eaten anything before the meeting._ (Anh ấy chưa ăn gì trước cuộc họp.)
- _If they had prepared better, they would have won the competition._ (Nếu họ chuẩn bị tốt hơn, họ đã thắng cuộc thi.)`;
    case "past_continuous":
      return `#### **Giải thích tiếng Việt**

Thì quá khứ tiếp diễn diễn tả hành động đang xảy ra tại một thời điểm trong quá khứ. Thì này dùng để nói về hành động đang diễn ra thì bị một việc ngắn hơn xen vào, hai hành động đồng thời, hoặc làm bối cảnh cho câu chuyện.

#### **Cách dùng**

- **Đang diễn ra tại một thời điểm:** _At 8 PM last night, I was watching TV._ (Tối qua lúc 8 giờ, tôi đang xem TV.)
- **Hai hành động cùng diễn ra:** _While he was reading, I was cooking._ (Trong khi anh ấy đang đọc sách, tôi đang nấu ăn.)
- **Hành động dài bị hành động ngắn xen vào:** _I was taking a shower when the phone rang._ (Tôi đang tắm thì điện thoại reo.)

#### **Cấu trúc**

- **Khẳng định:** S + was/were + V-ing. _I was reading a book at 9 PM._ (Lúc 9 giờ tôi đang đọc sách.)
- **Phủ định:** S + was/were not + V-ing. _We weren’t sleeping when you called._ (Chúng tôi không ngủ khi bạn gọi.)
- **Câu hỏi:** Was/Were + S + V-ing? _Were you studying at 10 PM yesterday?_ (Hôm qua lúc 10 giờ bạn đang học à?)

Các cụm **at + giờ trong quá khứ**, **while**, **when**, **all day/night yesterday** thường đứng đầu hoặc cuối câu. Quá khứ tiếp diễn nhấn mạnh quá trình đang diễn ra; quá khứ đơn thường diễn tả hành động hoàn tất hoặc hành động ngắn xen vào. Động từ chỉ trạng thái thường không dùng ở dạng tiếp diễn: _I knew the answer at that time._ (Lúc đó tôi biết câu trả lời.)

#### **Ví dụ**

- _I was doing my homework at 8 PM last night._ (Tối qua lúc 8 giờ tôi đang làm bài tập.)
- _She wasn’t listening when the teacher explained the lesson._ (Cô ấy không lắng nghe khi giáo viên giải thích bài.)
- _Were they playing tennis while it was raining?_ (Họ đang chơi quần vợt khi trời mưa à?)
- _While we were waiting for the bus, we saw an old friend._ (Trong khi chờ xe buýt, chúng tôi gặp một người bạn cũ.)
- _He was working in the garden all afternoon._ (Anh ấy làm việc trong vườn suốt buổi chiều.)`;
    case "simple_past":
      return `#### **Giải thích tiếng Việt**

Thì quá khứ đơn diễn tả hành động đã hoàn tất vào một thời điểm trong quá khứ và hiện không còn diễn ra.

#### **Cách dùng**

- **Hành động đã kết thúc, thường có thời điểm cụ thể:** _She visited Paris last summer._ (Cô ấy đã đến Paris vào mùa hè năm ngoái.)
- **Kể chuỗi hành động trong quá khứ:** _He woke up, brushed his teeth, and left for work._ (Anh ấy thức dậy, đánh răng rồi đi làm.)
- **Thói quen lặp lại trong quá khứ:** _When I was a child, I played outside every day._ (Khi còn nhỏ, ngày nào tôi cũng chơi ở ngoài.)
- **Sự kiện/lịch sử đã xảy ra:** _The Wright brothers invented the airplane._ (Anh em nhà Wright đã phát minh ra máy bay.)

#### **Cấu trúc**

- **Khẳng định:** S + V2/V-ed + O. _She bought a new car._ (Cô ấy đã mua một chiếc xe mới.)
- **Phủ định:** S + did not/didn’t + động từ nguyên mẫu. _She didn’t go to the party._ (Cô ấy đã không đến bữa tiệc.)
- **Câu hỏi:** Did + S + động từ nguyên mẫu? _Did you watch the match yesterday?_ (Hôm qua bạn có xem trận đấu không?)

Động từ có quy tắc thường thêm **-ed**; động từ bất quy tắc đổi dạng (go → went, buy → bought). Sau **did/didn’t**, động từ chính luôn ở dạng nguyên mẫu: _She didn’t go_, không dùng _didn’t went_. Từ chỉ thời gian như **yesterday**, **last week**, **two years ago** thường đứng cuối câu.

#### **Ví dụ**

- _I studied English last night._ (Tối qua tôi đã học tiếng Anh.)
- _She didn't like this movie._ (Cô ấy đã không thích bộ phim này.)
- _They travelled to Spain two years ago._ (Họ đã đi Tây Ban Nha hai năm trước.)
- _He finished his work before dinner._ (Anh ấy đã hoàn thành công việc trước bữa tối.)`;
    case "future_continuous":
      return `#### **Giải thích tiếng Việt**

Thì tương lai tiếp diễn diễn tả hành động sẽ đang diễn ra tại một thời điểm cụ thể trong tương lai. Thì này cũng dùng cho việc dự kiến/sắp xếp, câu hỏi lịch sự về dự định, hoặc hành động đang diễn ra khi một sự việc khác xảy đến.

#### **Cách dùng**

- **Đang diễn ra ở thời điểm tương lai:** _At 8 PM tomorrow, I will be studying._ (Tối mai lúc 8 giờ, tôi sẽ đang học.)
- **Kế hoạch hoặc dự đoán:** _She will be attending a conference next Monday._ (Thứ Hai tới cô ấy sẽ tham dự một hội nghị.)
- **Hỏi lịch sự về dự định:** _Will you be joining us for dinner?_ (Bạn sẽ dùng bữa tối cùng chúng tôi chứ?)
- **Chồng lấn với một sự việc khác:** _When you arrive, I will be waiting for you._ (Khi bạn đến, tôi sẽ đang đợi bạn.)

#### **Cấu trúc**

- **Khẳng định:** S + will be + V-ing. _He will be working late tonight._ (Tối nay anh ấy sẽ làm việc muộn.)
- **Phủ định:** S + will not/won’t be + V-ing. _She won’t be coming to the party._ (Cô ấy sẽ không đến bữa tiệc.)
- **Câu hỏi:** Will + S + be + V-ing? _Will you be waiting for me?_ (Bạn sẽ đợi tôi chứ?)

Các cụm như **at this time tomorrow**, **next week**, **when...**, **by noon**, **all day** thường cho biết thời điểm/khoảng thời gian của hành động. So với tương lai đơn, thì này nhấn mạnh quá trình đang diễn ra tại thời điểm tương lai, còn tương lai đơn thường nhấn mạnh hành động hoặc quyết định. Không dùng dạng tiếp diễn với động từ chỉ trạng thái: _I will know the answer soon._ (Tôi sẽ sớm biết câu trả lời.)`;
    case "present_perfect_continuous":
      return `#### **Giải thích tiếng Việt**

Thì hiện tại hoàn thành tiếp diễn diễn tả hành động bắt đầu trong quá khứ và vẫn đang diễn ra, hoặc vừa kết thúc nhưng còn dấu hiệu/tác động ở hiện tại.

#### **Cách dùng**

1. **Hành động bắt đầu trước đây và còn tiếp diễn:** _I have been working here for five years._ (Tôi đã và đang làm việc ở đây được năm năm.) _She has been studying since morning._ (Cô ấy đã học từ sáng đến giờ.)
2. **Hành động vừa diễn ra, còn biểu hiện ở hiện tại:** _He has been running, so he is out of breath._ (Anh ấy vừa chạy nên đang hụt hơi.) _It has been raining; the ground is wet._ (Trời đã mưa nên mặt đất đang ướt.)

#### **Cấu trúc**

- **Khẳng định:** S + have/has + been + V-ing. _They have been waiting for an hour._ (Họ đã chờ được một giờ.)
- **Phủ định:** S + have/has not + been + V-ing. _We haven’t been sleeping much lately._ (Gần đây chúng tôi ngủ không được nhiều.)
- **Câu hỏi:** Have/Has + S + been + V-ing? _Have you been exercising regularly?_ (Bạn có tập thể dục đều đặn dạo này không?)

**For** đi với khoảng thời gian; **since** đi với mốc bắt đầu. Các cụm **lately/recently**, **all day/morning/week** thường đặt cuối câu. So với hiện tại hoàn thành, thì này nhấn mạnh quá trình hoặc thời lượng; hiện tại hoàn thành thường nhấn mạnh kết quả. Động từ chỉ trạng thái thường không dùng ở dạng tiếp diễn: _I have known her for years._ (Tôi đã quen cô ấy nhiều năm.)

#### **Ví dụ**

- _She has been learning French for two years._ (Cô ấy đã học tiếng Pháp được hai năm.)
- _It has been raining since morning._ (Trời đã mưa từ sáng đến giờ.)
- _Have you been feeling okay lately?_ (Dạo này bạn có cảm thấy khỏe không?)
- _We haven’t been sleeping well these days._ (Dạo này chúng tôi ngủ không ngon.)`;
    case "present_perfect":
      return `#### **Giải thích tiếng Việt**

Thì hiện tại hoàn thành nói về việc đã xảy ra vào một thời điểm không xác định nhưng còn liên quan đến hiện tại; trải nghiệm; sự thay đổi; hoặc việc bắt đầu trong quá khứ và vẫn tiếp diễn đến nay.

#### **Cách dùng**

1. **Việc đã xảy ra, kết quả còn liên quan:** _I have finished my work._ (Tôi đã làm xong việc; kết quả này có ý nghĩa ở hiện tại.)
2. **Trải nghiệm, không nêu thời điểm cụ thể:** _They have visited Japan._ (Họ đã từng đến Nhật Bản.)
3. **Sự thay đổi theo thời gian:** _My English has improved since I started practicing._ (Tiếng Anh của tôi đã tiến bộ kể từ khi tôi bắt đầu luyện tập.)
4. **Việc bắt đầu trong quá khứ và còn tiếp diễn:** _I have lived here for five years._ (Tôi đã sống ở đây được năm năm.)

#### **Cấu trúc**

- **Khẳng định:** S + have/has + V3. _She has visited France._ (Cô ấy đã đến Pháp.)
- **Phủ định:** S + have/has not + V3. _They haven't seen this movie._ (Họ chưa xem bộ phim này.)
- **Câu hỏi:** Have/Has + S + V3? _Have you ever eaten sushi?_ (Bạn đã từng ăn sushi chưa?)

**For** đi với khoảng thời gian; **since** đi với mốc thời gian. _We have lived here for five years._ (Chúng tôi đã sống ở đây được năm năm.) _She has worked here since 2019._ (Cô ấy đã làm việc ở đây từ năm 2019.) Các trạng từ **just/already/ever/never** thường đứng trước V3; **yet** thường ở cuối câu phủ định hoặc câu hỏi. Phân biệt với quá khứ đơn: hiện tại hoàn thành không nêu thời điểm cụ thể và nhấn mạnh liên hệ hiện tại; quá khứ đơn nêu thời điểm đã kết thúc.

#### **Ví dụ**

- _She has just arrived at the airport._ (Cô ấy vừa đến sân bay.)
- _Have you ever met a famous person?_ (Bạn đã từng gặp người nổi tiếng chưa?)
- _We haven't finished the project yet._ (Chúng tôi vẫn chưa hoàn thành dự án.)
- _They have worked here for ten years._ (Họ đã làm việc ở đây được mười năm.)
- _The weather has changed a lot this month._ (Thời tiết đã thay đổi nhiều trong tháng này.)`;
    case "present_continuous":
      return `#### **Giải thích tiếng Việt**

Thì hiện tại tiếp diễn diễn tả hành động đang xảy ra lúc nói, tình huống tạm thời, kế hoạch tương lai đã sắp xếp hoặc xu hướng đang thay đổi.

#### **Cách dùng**

1. **Hành động đang diễn ra:** _She is reading a book._ (Cô ấy đang đọc sách.)
2. **Tình huống tạm thời:** _I am staying at my friend's house this week._ (Tuần này tôi đang ở nhà bạn.)
3. **Kế hoạch tương lai đã sắp xếp:** _We are meeting them at 7:00 AM._ (Chúng tôi sẽ gặp họ lúc 7 giờ sáng.)
4. **Xu hướng hoặc sự thay đổi:** _The world is getting warmer._ (Thế giới đang ấm lên.)

#### **Cấu trúc**

- **Khẳng định:** S + am/is/are + V-ing + O. _He is watching TV._ (Anh ấy đang xem TV.)
- **Phủ định:** S + am/is/are + not + V-ing + O. _She isn’t sleeping._ (Cô ấy không ngủ.)
- **Câu hỏi:** Am/Is/Are + S + V-ing + O? _Are they coming to the meeting?_ (Họ có đang đến buổi họp không?)

Trạng từ như **now**, **at the moment**, **right now** thường đứng đầu hoặc cuối câu. Khi thêm **-ing**, thông thường thêm trực tiếp; bỏ **-e** ở cuối (make → making), hoặc gấp đôi phụ âm cuối ở một số động từ ngắn (run → running).

#### **Ví dụ**

- _I am studying for my exam._ (Tôi đang ôn thi.)
- _She isn’t listening to music._ (Cô ấy không nghe nhạc.)
- _Are they coming to the party?_ (Họ có đến bữa tiệc không?)
- _The weather is getting colder._ (Thời tiết đang lạnh hơn.)
- _We are having lunch right now._ (Chúng tôi đang ăn trưa.)`;
    case "present_simple":
      return `#### **Giải thích tiếng Việt**

Thì hiện tại đơn diễn tả sự thật hiển nhiên, thói quen, hoạt động lặp lại, lịch trình cố định và trạng thái.

#### **Cách dùng**

1. **Sự thật và quy luật chung**: _The sun rises in the east._ (Mặt trời mọc ở phía đông.)
2. **Thói quen, hoạt động thường ngày**: _She drinks coffee every morning._ (Cô ấy uống cà phê mỗi sáng.)
3. **Lịch trình cố định**: _The train leaves at 7:00 AM._ (Tàu khởi hành lúc 7 giờ sáng.)
4. **Trạng thái, cảm xúc và giác quan**: _I love this song._ (Tôi yêu bài hát này.)

#### **Cấu trúc**

- **Khẳng định:** S + V(s/es) + O. Ví dụ: _He likes football._ (Anh ấy thích bóng đá.)
- **Phủ định:** S + do/does not + động từ nguyên mẫu + O. Ví dụ: _She doesn't like chocolate._ (Cô ấy không thích sô-cô-la.)
- **Câu hỏi:** Do/Does + S + động từ nguyên mẫu + O? Ví dụ: _Do you like reading books?_ (Bạn có thích đọc sách không?)

Với he/she/it, động từ thường thêm **-s** hoặc **-es**. Nếu động từ kết thúc bằng phụ âm + **y**, đổi **y** thành **ies**: _She studies English._ (Cô ấy học tiếng Anh.) Sau **does/doesn't**, động từ chính trở về nguyên mẫu: _He doesn't like football._ (Anh ấy không thích bóng đá.)

Trạng từ tần suất thường đứng trước động từ thường nhưng đứng sau động từ **to be**: _She always arrives on time._ (Cô ấy luôn đến đúng giờ.); _He is never late._ (Anh ấy không bao giờ đến muộn.)

#### **Ví dụ**

- _I read books every night._ (Tôi đọc sách mỗi tối.)
- _My mom doesn’t eat spicy food._ (Mẹ tôi không ăn đồ cay.)
- _Do you like ice cream?_ (Bạn có thích kem không?)
- _The bus arrives at 6 PM every day._ (Xe buýt đến lúc 6 giờ chiều mỗi ngày.)
- _She rarely goes out at night._ (Cô ấy hiếm khi ra ngoài vào buổi tối.)`;
    default:
      return undefined;
  }
};

export const getTense = (tense: string): string | undefined => {
  switch (tense) {
    case "present_simple": {
      return `#### **Definition**

The **Present Simple Tense** describes actions that happen regularly, general truths, habits, fixed arrangements, and states.

#### **Usage**

1. **General truths and facts**
    - The sun rises in the east.
    - Water boils at 100°C.
2. **Habits and routines**
    - She drinks coffee every morning.
    - I go to school by bus.
3. **Fixed schedules and timetables**
    - The train leaves at 7:00 AM.
    - The shop opens at 9 AM and closes at 10 PM.
4. **States, emotions, and senses**
    - I love this song.
    - She knows the answer.

#### **Structure**

✅ **Affirmative:**  

👉 **S + V(s/es) + O.**

- He **likes** football.
- They **work** in a bank.

❌ **Negative:**  

👉 **S + do/does not + V (bare infinitive) + O.**

- She **does not (doesn't) like** chocolate.
- We **do not (don’t) play** tennis on Sundays.

❓ **Interrogative:**  

👉 **Do/Does + S + V (bare infinitive) + O?**

- **Do** you like reading books?
- **Does** she work here?
#### Adverbs of Frequency:
Here’s a percentage breakdown of **Adverbs of Frequency** to show how often they indicate an action occurs:

| **Adverb**       | **Percentage (%)** | **Example Sentence**                     |
| ---------------- | ------------------ | ---------------------------------------- |
| **Always**       | 100%               | She **always** wakes up early.           |
| **Usually**      | 80-90%             | He **usually** goes to the gym.          |
| **Often**        | 60-80%             | They **often** visit their grandparents. |
| **Sometimes**    | 30-50%             | I **sometimes** eat fast food.           |
| **Occasionally** | 20-30%             | She **occasionally** goes hiking.        |
| **Rarely**       | 5-10%              | He **rarely** watches TV.                |
| **Seldom**       | 5-10%              | We **seldom** go to the beach.           |
| **Never**        | 0%                 | She **never** drinks coffee.             |

📌 **Position**: Adverbs usually come before the main verb but after the verb "to be".

- **She always arrives** on time.
- **He is never** late.

#### **Notes

1. **Adding -s or -es in the third-person singular**
    - Most verbs: **Add -s** → **She works.**
    - Verbs ending in **-ch, -sh, -x, -ss, -o**: **Add -es** → **He watches TV.**
    - Verbs ending in **consonant + y**: **Change "y" to "ies"** → **She studies English.**
2. **Do/Does in negative and question forms**
    - Use **"does"** for **he/she/it**, and the main verb stays in **base form**.
    - ❌ He **doesn't likes** football.
    - ✅ He **doesn't like** football.
3. **Stative verbs**
    - ❌ I **am loving** this song.
    - ✅ I **love** this song.

#### **Examples**
- **I read** books every night.
- **My mom doesn’t eat** spicy food.
- **Do you like** ice cream?
- **The bus arrives** at 6 PM every day.
- **She rarely goes** out at night.
`;
    }
    case "future_continuous": {
      return `#### **Definition**
The **Future continuous tense** describes an action that will be in progress at a specific time in the future. It is often used to indicate planned or expected actions.

#### **Usage**
1. An action that will be in progress at a specific time in the future
	1. At 8 PM tomorrow, I will be studying.
	2. This time next week, I will be traveling to Japan.
2. Planned or expected future actions
	1. She will be attending a conference next Monday.
	2. They will be visiting their grandparents next weekend.
3. Polite inquiries about someone's plan (less direct than Simple Future)
	1. Will you be joining us for dinner?
	2. Will she be using the car tomorrow?
4. Ongoing actions in the future that overlap with another event
	1. When you arrive, I will be waiting for you.
	2. By the time she calls, we will be having dinner.
#### **Structure**

✅ **Affirmative:**  
👉 **S + will be + V-ing + O.**

- He **will be working** late tonight.
- They **will be celebrating** their anniversary next month.

✅ **Negative:**  
👉 **S + will not (won’t) be + V-ing + O.**

- She **won’t be coming** to the party.
- I **won’t be using** my laptop tomorrow morning.

✅ **Interrogative:**  
👉 **Will + S + be + V-ing + O?**

- **Will** you **be waiting** for me?
- **Will** she **be cooking** dinner when we arrive?

#### **Adverbs Commonly Used**

| **Adverb**                     | **Example Sentence**                                 |
| ------------------------------ | ---------------------------------------------------- |
| At this time tomorrow          | At this time tomorrow, I will be flying to New York. |
| Next (week, month, year, etc.) | Next Week, she will be presenting her project.       |
| When + another action          | When you arrive, We will be eating dinner.           |
| By (specific time)             | By noon, they will be working on the report.         |
| All day/night                  | He will be studying all day.                         |

📌 **Position:** These adverbs usually appear at the beginning or end of the sentence.
#### **Notes**

1. **Future Continuous vs. Future Simple**
    - **Future Simple** → Focuses on a completed future action.
    - **Future Continuous** → Focuses on an ongoing action at a specific future time.
    - ✅ I **will call** you at 7 PM. (Completed action)
    - ✅ I **will be calling** you at 7 PM. (Ongoing action at that time)
2. **Not used with stative verbs**
    - ❌ I **will be knowing** the answer soon.
    - ✅ I **will know** the answer soon.`;
    }
    case "present_continuous": {
      return `#### **Definition**

The **Present Continuous Tense** describes actions happening at the moment of speaking, temporary situations, future arrangements, or changing trends.

#### **Usage**

1. **Action happening now**
    - She is reading a book.
    - They are playing football.
2. **Temporary Situations**
    - I am staying at my friend's house this week.
    - He is working on a new project.
3. **Future arrangements (with a specific time)**
    - We are meeting them at 7:00 AM.
    - She is traveling to Japan next week.
4. **Trends and changes**
    - The world is getting warmer.
    - More people are using electric cars.

#### **Structure**

✅ **Affirmative:**  

👉 **S + am/is/are + V-ing + O.**

- He is watching TV.
- They are studying English

❌ **Negative:**  

👉 **S + am/is/are + not + V-ing + O.**

- She **isn’t sleeping**.
- We **aren't going** to the party.

❓ **Interrogative:**  

👉 **Am/Is/Are + S + V-ing + O?**

- **Is** she cooking?
- **Are** they coming to the meeting?
#### Adverbs of Frequency:
Here’s a percentage breakdown of **Adverbs of Frequency** to show how often they indicate an action occurs:

| **Adverb**               | **Example Sentence**                          |
| ------------------------ | --------------------------------------------- |
| **Now**                  | She is working **now**.                       |
| **At the moment**        | They are watching a movie **at the moment**.  |
| **Right now**            | I'm writing an email **right now**.           |
| **Nowadays**             | More people are learning coding **nowadays**. |
| **This week/month/year** | He is traveling a lot **this month**.         |


📌 **Position**: These adverbs usually appear at the end or beginning of a sentence.

- **Nowadays**, more people are learning coding.
- I'm coding **right now**.
#### **Notes
1. **Spelling rules for -ing forms**
    - Most verbs: **Add -ing**: **play → playing**
    - Verbs ending in **-e**: Drop **-e**, add **-ing**: **make** → **making**
    - **Short verbs (CVC pattern):** Double the last consonant → **run → running**

#### **Examples**
- **I am studying** for my exam.
- **She isn’t listening** to music.
- **Are they coming** to the party?
- **The weather is getting** colder.
- **We are having** lunch right now.
`;
    }
    case "present_perfect": {
      return `#### **Definition**
The **Present Perfect Tense** describes actions that happened at an unspecified time but have a connection to the present, experiences, changes, or actions that started in the past and continue until now.

#### **Usage**
1. Unspecified past actions with present relevance
	- I have finished my work. (The job done, and the result matters now)
	- She has lost the key. (She doesn't have them now)
2. Life experiences (without specific time)
	- They have visited Japan.
	- He has never tried sushi.
3. Changes over time
	- The city has grown a lot in recent years.
	- My English has improved since I started practicing.
4. Actions that started in the past and continue until now
	- I have lived here for five years.
	- She has worked at this company since 2020.

#### **Structure**

✅ **Affirmative:**  
👉 **S + has/have + V3 (past participle) + O.**

- She **has visited** France.
- We **have known** each other for years.

✅ **Negative:**  
👉 **S + has/have not + V3 + O.**

- He **has not (hasn't) finished** his homework.
- They **have not (haven’t) seen** this movie.

✅ **Interrogative:**  
👉 **Has/Have + S + V3 + O?**

- **Have** you **ever eaten** sushi?
- **Has** she **called** you yet?

#### **Adverbs** 

| **Adverb**            | **Example Sentence**                  |
| --------------------- | ------------------------------------- |
| Just                  | I have just finished my homework.     |
| Already               | She has already left the office.      |
| Yet                   | Have you finished your work yet?      |
| Ever                  | Have you ever been to Paris?          |
| Never                 | I have never met him before.          |
| For + period          | We have lived here for five years.    |
| Since + point in time | She has worked here since 2019.       |
| So far                | They have made great progress so far. |
| Recently/Lately       | He has started a new job lately.      |

📌 **Position:**

- **Just, already, ever, never**: Before the main verb (past participle).
- **Yet**: At the end of the sentence (in negatives & questions).

#### **Notes**
1. **For vs. Since**
    - **For** + a period of time → **I have lived here for 3 years.**
    - **Since** + a specific point in time → **I have lived here since 2020.**
2. **Present Perfect vs. Past Simple**
    - Present Perfect: **Unspecified time / Still relevant** → **I have seen that movie.**
    - Past Simple: **Specific past time** → **I saw that movie last night.**

#### **Examples**
- She has just arrived at the airport.
- Have you ever met a famous person.
- We haven't finished the project yet.
- They have worked here for ten years.
- The weather has changed a lot this month.`;
    }
    case "present_perfect_continuous": {
      return `#### **Definition**

The **Present Perfect Continuous Tense** describes actions that started in the past and are still happening now or actions that have recently stopped but have visible effects.

#### **Usage**

1. **Actions that started in the past and continue until now**
    
    - I **have been working** here for five years.
    - She **has been studying** since morning.
2. **Recent actions with visible effects**

    - He **has been running**, so he is out of breath.
    - It **has been raining**, the ground is wet.

#### **Structure**

✅ **Affirmative:**  
👉 **S + has/have + been + V-ing + O.**

- They **have been waiting** for an hour.
- She **has been practicing** the piano.

✅ **Negative:**  
👉 **S + has/have not + been + V-ing + O.**

- He **has not (hasn't) been feeling** well.
- We **haven’t been sleeping** much lately.

✅ **Interrogative:**  
👉 **Has/Have + S + been + V-ing + O?**

- **Have** you **been exercising** regularly?
- **Has** she **been studying** hard?

#### **Adverbs Commonly Used**

| **Adverb**               | **Example Sentence**                             |
| ------------------------ | ------------------------------------------------ |
| **For**                  | I **have been working** here **for** 3 hours.    |
| **Since**                | She **has been living** here **since** 2020.     |
| **Lately/Recently**      | They **have been traveling** a lot **recently**. |
| **All day/morning/week** | He **has been studying** all morning.            |

📌 **Position:** These adverbs usually appear at the end of the sentence.

#### **Notes**
1. **Present Perfect Continuous vs. Present Perfect**
    - **Present Perfect** → Focus on result → **I have written three reports.**
    - **Present Perfect Continuous** → Focus on duration → **I have been writing reports all day.**
2. **Stative Verbs Are Not Used in Continuous Form**
    - ❌ I **have been knowing** her for years.
    - ✅ I **have known** her for years.

#### **Examples**

- **She has been learning** French for two years.
- **It has been raining** since morning.
- **Have you been feeling** okay lately?
- **We haven’t been sleeping** well these days.`;
    }
    case "simple_past": {
      return `#### **Definition**

The **Simple Past Tense** describes completed actions in the past. These actions happened at a specific time and are no longer occurring.

#### **Usage**

1. Completed actions in the past (with a specific time)
	- She visited Paris last summer.
	- He watched a movie yesterday.
2. A sequence of past actions
	- He woke up, brushed his teeth, and left for work.
	- She entered the room and sat down.
3. Past habits or repeated actions
	- When I was a child, I played outside every day.
	- He always carried a notebook.
4. Pasts facts or general truths
	- The Wright brothers invented the airplane.
	- Dinosaurs lived millions of years ago. 

#### **Structure**

✅ **Affirmative:**  
👉 **S + V2 (past form) + O.**

- She **bought** a new car.
- They **traveled** to Japan last year.

✅ **Negative:**  
👉 **S + did not (didn’t) + V (bare infinitive) + O.**

- She **did not (didn’t) go** to the party.
- We **did not (didn’t) finish** the project.

✅ **Interrogative:**  
👉 **Did + S + V (bare infinitive) + O?**

- **Did** you **watch** the match yesterday?
- **Did** she **call** you last night?

#### **Adverbs Commonly Used**

| **Adverb**                     | **Example Sentence**                  |
| ------------------------------ | ------------------------------------- |
| Yesterday                      | I met her yesterday.                  |
| Last (week, month, year, etc.) | He went to London last summer.        |
| Ago                            | He left the company two years ago.    |
| In (specific past time period) | She was born in 2020.                 |
| When (past time clause)        | We went home when it started raining. |
| Once, twice, three times, etc. | I called him twice.                   |

📌 **Position:** These adverbs usually appear at the end of the sentence.

#### **Notes**
1. **Regular vs. Irregular Verbs**
    - **Regular verbs:** Add **-ed** → **work → worked**, **play → played**
    - **Irregular verbs:** Change form → **go → went**, **buy → bought**, **see → saw**
2. **Did + Bare Infinitive in Questions & Negatives**
    - ❌ She **didn’t went** to school.
    - ✅ She **didn’t go** to school.

#### **Examples**

- I studied English last night.
- She didn't like this movie.
- Did you visited grandparents.
- They travelled to Spain two year ago.
- He finished his work before dinner.`;
    }
    case "past_continuous": {
      return `#### **Definition**

The **Past Continuous Tense** describes actions that were happening at a specific time in the past. It is used to show an ongoing action that was interrupted or to set the background scene in a story.
#### **Usage**

1. An action in progress at a specific time in the past
	- At 8 PM last night, I was watching TV.
	- She was sleeping at midnight.
2. Two actions happening at the same time in the past
	- While he was reading, I was cooking.
	- They were dancing when the brand was playing.
3. An ongoing action interrupted by a shorter actions
	- I was taking a shower when the phone rang.
	- They were walking home when it started to rain.
#### **Structure**

✅ **Affirmative:**  
👉 **S + was/were + V-ing + O.**

- I **was reading** a book at 9 PM.
- They **were playing** football in the park.

✅ **Negative:**  
👉 **S + was/were not (wasn't/weren't) + V-ing + O.**

- She **was not (wasn't) watching** TV last night.
- We **weren’t sleeping** when you called.

✅ **Interrogative:**  
👉 **Was/Were + S + V-ing + O?**

- **Were** you **studying** at 10 PM yesterday?
- **Was** he **working** when the boss arrived?

#### **Adverbs Commonly Used**

| **Adverb**                     | **Example Sentence**                           |
| ------------------------------ | ---------------------------------------------- |
| **At + specific time in past** | At 7 PM yesterday, I **was having** dinner.    |
| **At this time + past time**   | At this time last week, we **were traveling**. |
| **While**                      | **While** she **was cooking**, he was cleaning.|
| **When**                       | I **was studying** **when** my friend called.  |
| **All day/night yesterday**    | It **was raining** all day yesterday.          |

📌 **Position:** These adverbs usually appear at the beginning or end of the sentence.

#### **Notes**
1. **Past Continuous vs. Simple Past**
    - **Past Continuous** → Focuses on an ongoing action in progress in the past.
    - **Simple Past** → Focuses on a completed action or the interrupting shorter action.
    - ✅ I **was watching** a movie when she **arrived**.
2. **Stative verbs are not normally used in continuous form**
    - ❌ I **was knowing** the answer at that time.
    - ✅ I **knew** the answer at that time.

#### **Examples**

- **I was doing** my homework at 8 PM last night.
- **She wasn’t listening** when the teacher explained the lesson.
- **Were they playing** tennis while it was raining?
- **While we were waiting** for the bus, we saw an old friend.
- **He was working** in the garden all afternoon.`;
    }
    case "past_perfect": {
      return `#### **Definition**

The **Past Perfect Tense** describes an action that happened before another past action or before a specific time in the past. It shows which event occurred first

#### **Usage**

1. An action completed before another past action
	1. When I arrived. she had already left.
	2. He had finished his homework before dinner.
2. An action completed before a specific time in the past.
	1. By 10 AM, they had already eaten breakfast.
	2. She had never seen the ocean before 2010.
3. Reported Speech (indirect speech)
	1. She said she had visited Paris before.
	2. He told me he had lost his phone.
4. Third conditional (Unreal past situations)
	1. If I had studied, I would have passed the exam.
	2. They would have arrived earlier if they had taken a taxi.
#### **Structure**

✅ **Affirmative:**  
👉 **S + had + V3 (past participle) + O.**

- She **had left** before I called.
- They **had finished** the project by noon.

✅ **Negative:**  
👉 **S + had not (hadn’t) + V3 + O.**

- She **had not (hadn’t) seen** that movie before.
- We **hadn’t met** him before the party.

✅ **Interrogative:**  
👉 **Had + S + V3 + O?**

- **Had** you **ever traveled** abroad before 2015?
- **Had** she **finished** her work before the deadline?

#### **Adverbs Commonly Used**

| **Adverb**  | **Example Sentence**                  |
| ----------- | ------------------------------------- |
| Before      | She had left before I arrived.        |
| After       | After he had eaten, he went to bed.   |
| Already     | They had already finished the exam.   |
| By the time | By the time I arrived, they had left. |
| Never       | I had never seen snow before.         |
| Just        | He had just gone out when I called.   |


📌 **Position:** These adverbs usually appear before the **main verb** or at the end of the sentence.

#### **Notes**
1. **Past Perfect vs. Simple Past**
    - **Past Perfect** → Action that happened first
    - **Simple Past** → Action that happened later
    - ✅ I **had studied** before I **took** the test.
2. **Past Perfect is often used with time expressions like "before," "after," and "by the time."**
    - **Before** I arrived, she **had left**.
    - **After** he **had finished** lunch, he took a nap.

#### **Examples**

- **She had never traveled** abroad before 2020.
- **Had you studied** English before moving to the UK?
- **By the time we reached** the station, the train **had already left**.
- **He hadn’t eaten** anything before the meeting.
- **If they had prepared** better, they would have won the competition.`;
    }
    case "past_perfect_continuous": {
      return `#### **Definition**

The **Past Perfect Continuous Tense** describes an action that **was ongoing for a period of time before another past action or a specific time in the past**. It emphasizes the duration of the action.

#### **Usage**

1. **An action that was happening over time before another past action**
    
    - He **had been studying** for hours before he took a break.
    - They **had been waiting** for an hour before the bus arrived.
2. **An action that was happening before a specific time in the past**
    
    - By 8 PM, she **had been working** for five hours.
    - I **had been running** for 30 minutes before it started raining.
3. **Cause of a past event (showing a reason for something in the past)**
    
    - She was tired because she **had been working** all day.
    - His hands were dirty because he **had been painting** the walls.

#### **Structure**

✅ **Affirmative:**  
👉 **S + had been + V-ing + O.**

- She **had been reading** for two hours before she slept.
- They **had been playing** football before it started raining.

✅ **Negative:**  
👉 **S + had not (hadn’t) been + V-ing + O.**

- He **had not (hadn’t) been sleeping** well before the trip.
- We **hadn’t been waiting** long when the taxi arrived.

✅ **Interrogative:**  
👉 **Had + S + been + V-ing + O?**

- **Had** she **been studying** before the exam?
- **Had** they **been working** together for a long time?

#### **Adverbs Commonly Used**

|**Adverb**|**Example Sentence**|
|---|---|
|**For (a duration of time)**|She **had been studying** for three hours.|
|**Since (a specific point in time)**|They **had been living** there since 2010.|
|**Before**|He **had been working** before he got sick.|
|**By the time**|By the time we arrived, they **had been waiting** for an hour.|
|**All day/morning/week**|She **had been cooking** all day.|

📌 **Position:** These adverbs usually appear at the end of the sentence or after "had been."

#### **Notes**

1. **Difference between Past Perfect and Past Perfect Continuous**
    - **Past Perfect** → Focuses on the completion of an action.
    - **Past Perfect Continuous** → Focuses on the duration of an action.
    - ✅ I **had studied** before the test. (Completed action)
    - ✅ I **had been studying** for three hours before the test. (Duration emphasized)
2. **Stative verbs are not used in continuous tenses**
    - ❌ He **had been knowing** the answer.
    - ✅ He **had known** the answer.

#### **Examples**

- **She had been working** at the company for five years before she quit.
- **Had you been waiting** long before the train arrived?
- **By the time we got home**, it **had been raining** for hours.
- **I was exhausted because** I **had been running** for an hour.
- **They hadn’t been sleeping** well before their vacation.`;
    }
    case "future_simple": {
      return `#### **Definition**

The **Future Simple Tense** describes actions that will happen in the future, predictions, promises, offers, decisions made at the moment, or general facts about the future.
#### **Usage**

1. **Decisions made at the moment of speaking**
    - I **will help** you with your homework.
    - She **will call** you later.
2. **Predictions (often with _think, believe, probably, etc._)
    - It will likely rain** tomorrow.
    - He **will probably pass** the exam.
3. **Promises, offers, and requests**
    - I **will always love** you. (Promise)
    - **Will you help** me with this? (Request)
    - Don’t worry, I **will carry** your bag. (Offer)
4. **Future facts or general truths**
    - The sun **will rise** at 6 AM.
    - In 50 years, people **will travel** to Mars.

#### **Structure**

✅ **Affirmative:**  
👉 **S + will + V (bare infinitive) + O.**

- She **will visit** her grandmother next weekend.
- They **will finish** their project soon.

✅ **Negative:**  
👉 **S + will not (won’t) + V (bare infinitive) + O.**

- He **will not (won’t) come** to the party.
- I **won’t forget** your birthday.

✅ **Interrogative:**  
👉 **Will + S + V (bare infinitive) + O?**

- **Will** you **join** us for dinner?
- **Will** she **be** there on time?

#### **Adverbs Commonly Used**

| **Adverb**                        | **Example Sentence**                    |
| --------------------------------- | --------------------------------------- |
| **Tomorrow**                      | She **will go** shopping tomorrow.      |
| **Next (week/month/year)**        | We **will travel** next summer.         |
| **Soon**                          | I **will finish** the report soon.      |
| **In (time period)**              | They **will arrive** in an hour.        |
| **Probably/Definitely/Certainly** | He **will probably win** the game.      |
| **I think/I believe**             | I **think** she **will like** the gift. |

📌 **Position:** These adverbs usually appear before the **main verb** or at the end of the sentence.

#### **Notes**
1. **Will vs. Going to**
    - **Will** → Used for spontaneous decisions, promises, predictions without evidence.
    - **Going to** → Used for planned actions or predictions with evidence.
    - ✅ I **will help** you. (Decision at the moment)
    - ✅ I **am going to travel** to Paris next month. (Planned action)
2. **Shall** (more formal, used with _I/we_)
    - **Shall we go** to the cinema? (Suggestion)
    - **I shall return** soon. (Formal promise)

#### **Examples**

- **She will study** abroad next year.
- **Will you visit** your parents this weekend?
- **They won’t be** at the meeting.
- **I think he will get** the job.
- **By 2050, people will use** flying cars.`;
    }
    case "future_perfect": {
      return `#### **Definition**

The **Future Perfect Tense** describes an action that **will be completed before a specific time in the future**. It emphasizes the **completion** of the action.
#### **Usage**

1. **An action that will be completed before a specific future time**
    - By next year, I **will have graduated** from university.
    - She **will have finished** the project before the deadline.
2. **An action completed before another future action**
    - By the time you arrive, we **will have left**.
    - He **will have cooked** dinner before she gets home.
3. **To express certainty about the past from a future perspective**
    - They **will have reached** their destination by now.
    - You **will have heard** the news by tomorrow.
#### **Structure**

✅ **Affirmative:**  
👉 **S + will have + V3 (past participle) + O.**

- He **will have written** the report by Friday.
- They **will have completed** the project before the meeting.

✅ **Negative:**  
👉 **S + will not (won’t) have + V3 (past participle) + O.**

- She **won’t have arrived** by 10 PM.
- I **won’t have finished** my work before noon.

✅ **Interrogative:**  
👉 **Will + S + have + V3 (past participle) + O?**

- **Will** you **have completed** the task by tomorrow?
- **Will** she **have finished** the book before the exam?

#### **Adverbs Commonly Used**

|**Adverb**|**Example Sentence**|
|---|---|
|**By (time)**|By next week, she **will have moved** to a new house.|
|**Before (specific event/time)**|She **will have arrived** before dinner.|
|**By the time + another action**|By the time he wakes up, we **will have left**.|
|**In (duration)**|In two years, I **will have completed** my degree.|
|**Already**|By next month, they **will have already finished** the project.|

📌 **Position:** These adverbs usually appear at the beginning or end of the sentence.
#### **Notes**

1. **Future Perfect vs. Future Simple**
    
    - **Future Simple** → Focuses on an action that will happen.
    - **Future Perfect** → Focuses on an action that will be completed before a certain time.
    - ✅ She **will submit** the report tomorrow. (Action happens in the future)
    - ✅ She **will have submitted** the report by tomorrow. (Action is completed before tomorrow)
2. **Not used with stative verbs**
    
    - ❌ He **will have been knowing** the answer by then.
    - ✅ He **will have known** the answer by then.

#### **Examples**

- **By 2026, I will have finished** my studies.
- **Will you have completed** the assignment by Monday?
- **She won’t have arrived** before noon.
- **By the time we reach the station, the train will have left**.
- **In five years, they will have built** a new hospital.`;
    }
    case "future_perfect_continuous": {
      return `#### **Definition**

The **Future Perfect Continuous Tense** describes an action that **will have been happening for a duration of time before a specific point in the future**. It emphasizes **both the duration and the completion of the action**.

#### **Usage**

1. **An action continuing up to a specific time in the future**
    - By next month, I **will have been working** here for five years.
    - In 2026, she **will have been living** in New York for a decade.
2. **An action that will be ongoing before another future action or event**
    - By the time he arrives, we **will have been waiting** for two hours.
    - She **will have been studying** all night before the exam.
3. **Emphasizing the duration of a future action**
    
    - When they retire, they **will have been teaching** for 40 years.
    - By next summer, I **will have been traveling** around the world for a year.

#### **Structure**

✅ **Affirmative:**  
👉 **S + will have been + V-ing + O.**

- He **will have been working** here for ten years by next July.
- By this time next year, they **will have been studying** English for three years.

✅ **Negative:**  
👉 **S + will not (won’t) have been + V-ing + O.**

- She **won’t have been waiting** long when we arrive.
- By December, I **won’t have been working** at this company for a full year yet.

✅ **Interrogative:**  
👉 **Will + S + have been + V-ing + O?**

- **Will** you **have been living** here for a year by December?
- **Will** she **have been practicing** for long before the competition?

#### **Adverbs Commonly Used**

|**Adverb**|**Example Sentence**|
|---|---|
|**By (time)**|By 2030, he **will have been working** at the company for 20 years.|
|**For (duration)**|By next year, she **will have been studying** for five years.|
|**By the time + another action**|By the time they arrive, we **will have been waiting** for an hour.|
|**Before (specific event)**|Before the concert starts, they **will have been rehearsing** for weeks.|
|**In (duration)**|In three months, I **will have been training** for a year.|

📌 **Position:** These adverbs usually appear at the beginning or end of the sentence.

#### **Notes**

1. **Future Perfect Continuous vs. Future Perfect**
    - **Future Perfect** → Focuses on the completion of an action.
    - **Future Perfect Continuous** → Focuses on the duration of an action before a future time.
    - ✅ By 5 PM, I **will have finished** my work. (Completed action)
    - ✅ By 5 PM, I **will have been working** for eight hours. (Ongoing action for a duration)
2. **Not used with stative verbs**
    - ❌ He **will have been knowing** her for years.
    - ✅ He **will have known** her for years.

#### **Examples**
- **By the end of this year, I will have been working** at this company for five years.
- **Will she have been studying** English for long before she moves to the UK?
- **They won’t have been traveling** for a full month before they return home.
- **By the time you call, I will have been sleeping** for a few hours.
- **In two months, we will have been building** this house for a year.`;
    }
    case "near_future": {
      return `#### **Definition**

The **Near Future** refers to actions or events that are planned, expected, or about to happen soon. It is commonly expressed using:

1. **"Be going to"** → Used for planned actions or predictions based on present evidence.
2. **Present Continuous** → Used for fixed arrangements shortly.

---

### **1. "Be Going To" for the Near Future**
#### **Usage**
1. **Planned actions (intentions)**
    - I **am going to visit** my grandma this weekend.
    - She **is going to start** a new job next month.
2. **Predictions based on evidence**
    - Look at those clouds! It **is going to rain** soon.
    - He **is going to fall** if he keeps running like that!

#### **Structure**

✅ **Affirmative:**  
👉 **S + am/is/are + going to + V (base form) + O.**

- They **are going to travel** to Japan next summer.
- He **is going to buy** a new phone.

✅ **Negative:**  
👉 **S + am/is/are + not + going to + V (base form) + O.**

- I **am not going to eat** junk food anymore.
- She **isn’t going to attend** the meeting.

✅ **Interrogative:**  
👉 **Am/Is/Are + S + going to + V (base form) + O?**

- **Are you going to watch** the movie tonight?
- **Is she going to move** to a new apartment?

---

### **2. Present Continuous for the Near Future**
#### **Usage**
1. **Fixed arrangements with a specific time**
    - I **am meeting** my friends at 7 PM.
    - She **is flying** to Paris tomorrow morning.
2. **Official schedules or appointments**
    - The CEO **is arriving** at 10 AM for the meeting.
    - We **are having** dinner with our parents this weekend.
#### **Structure**

✅ **Affirmative:**  
👉 **S + am/is/are + V-ing + O.**

- I **am having** lunch with my boss tomorrow.
- They **are leaving** for Spain next week.

✅ **Negative:**  
👉 **S + am/is/are + not + V-ing + O.**

- He **isn’t coming** to the party tonight.
- We **aren’t meeting** the client tomorrow.

✅ **Interrogative:**  
👉 **Am/Is/Are + S + V-ing + O?**

- **Are you coming** to the meeting?
- **Is she having** a party this Saturday?

---

#### **Notes**

1. **"Be going to" vs. Present Continuous for Future**
    - **"Be going to"** → Used for general plans or predictions.
    - **Present Continuous** → Used for fixed plans with a specific time.
    - ✅ We **are going to visit** Italy next year. (General plan)
    - ✅ We **are visiting** Italy next Monday. (Fixed schedule)
2. **Not used for timetables**
    - ❌ The train **is leaving** at 5 PM.
    - ✅ The train **leaves** at 5 PM. (Use Present Simple for timetables)

---

#### **Examples**
- I **am going to buy** a new laptop next week.
- She **is meeting** her professor at 2 PM.
- **Are you going to study** abroad next year?
- **Is he coming** to the office tomorrow?
- Look at the sky! It **is going to snow** soon.`;
    }
  }
};
